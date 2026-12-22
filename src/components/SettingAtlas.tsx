import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  APILoadingStatus,
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { ExternalLink, Loader2, MapPin, Search } from 'lucide-react';
import type { AnchoredPlace } from '../types/story';
import { formatCoordinates, isQuotaError } from '../utils/storyUtils';

const MAPS_ATTRIBUTION_IDS = ['gmp_mcp_codeassist_v1_aistudio'];

interface SettingAtlasProps {
  suggestedQuery: string;
  anchoredPlace: AnchoredPlace | null;
  onAnchorPlace: (place: AnchoredPlace) => void;
  onAnchorAndRewrite: (place: AnchoredPlace) => void;
}

interface PlaceMarkerItemProps {
  place: AnchoredPlace;
  isSelected: boolean;
  isAnchored: boolean;
  onSelect: (place: AnchoredPlace) => void;
  onClose: () => void;
  onAnchor: (place: AnchoredPlace) => void;
  onAnchorAndRewrite: (place: AnchoredPlace) => void;
}

function PlaceMarkerItem({
  place,
  isSelected,
  isAnchored,
  onSelect,
  onClose,
  onAnchor,
  onAnchorAndRewrite,
}: PlaceMarkerItemProps) {
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: place.lat, lng: place.lng }}
        title={place.name}
        onClick={() => onSelect(place)}
      >
        <Pin
          background={isAnchored || isSelected ? '#1D4ED8' : '#141619'}
          borderColor={isAnchored || isSelected ? '#1E3A8A' : '#000000'}
          glyphColor="#FFFFFF"
          scale={isAnchored || isSelected ? 1.15 : 0.95}
        />
      </AdvancedMarker>
      {isSelected && marker && (
        <InfoWindow anchor={marker} maxWidth={280} onCloseClick={onClose}>
          <div className="space-y-2.5 p-1 font-sans text-[#141619]">
            <div className="space-y-0.5">
              <p className="text-sm font-semibold leading-snug">{place.name}</p>
              <p className="text-xs leading-relaxed text-[#525866]">{place.address}</p>
              <p className="text-[11px] text-[#6B7280] tabular-nums">
                {formatCoordinates(place.lat, place.lng)}
              </p>
            </div>
            <div className="flex flex-col gap-1.5 pt-0.5">
              <button
                type="button"
                onClick={() => onAnchor(place)}
                className="inline-flex min-h-[34px] w-full items-center justify-center rounded-md bg-[#1D4ED8] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#1E40AF] cursor-pointer"
              >
                {isAnchored ? 'Anchored to story' : 'Anchor story here'}
              </button>
              <button
                type="button"
                onClick={() => onAnchorAndRewrite(place)}
                className="inline-flex min-h-[34px] w-full items-center justify-center rounded-md border border-[#141619]/[0.14] bg-white px-3 py-1.5 text-xs font-medium text-[#141619] transition-colors hover:bg-[#F6F7F9] cursor-pointer"
              >
                Rewrite opening for this place
              </button>
              {place.googleMapsUri && (
                <a
                  href={place.googleMapsUri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1 pt-0.5 text-[11px] font-medium text-[#525866] hover:text-[#1D4ED8] hover:underline"
                >
                  <span>Open in Google Maps</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

interface AtlasInnerProps extends SettingAtlasProps {
  activeQuery: string;
}

function AtlasInner({
  activeQuery,
  anchoredPlace,
  onAnchorPlace,
  onAnchorAndRewrite,
}: AtlasInnerProps) {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const coreLib = useMapsLibrary('core');
  const loadingStatus = useApiLoadingStatus();

  const [places, setPlaces] = useState<AnchoredPlace[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const lastFetchedKeyRef = useRef<string>('');
  const requestIdRef = useRef<number>(0);

  // Run Places API (New) Text Search whenever primitive activeQuery or retryCount changes
  useEffect(() => {
    const trimmed = activeQuery.trim();
    if (!trimmed || !placesLib) return;

    const requestKey = `${trimmed}::${retryCount}`;
    if (lastFetchedKeyRef.current === requestKey) return;
    lastFetchedKeyRef.current = requestKey;

    const currentRequestId = ++requestIdRef.current;
    let cancelled = false;

    setIsSearching(true);
    setSearchError(null);

    const request = {
      textQuery: trimmed,
      fields: ['id', 'displayName', 'formattedAddress', 'location', 'googleMapsURI'],
      language: 'en-US',
      maxResultCount: 5,
    };

    type PlaceResult = {
      id?: string;
      displayName?: string | null;
      formattedAddress?: string | null;
      location?: { lat: () => number; lng: () => number } | null;
      googleMapsURI?: string | null;
    };

    void placesLib.Place.searchByText(request)
      .then((response: { places?: PlaceResult[] }) => {
        if (cancelled || currentRequestId !== requestIdRef.current) return;

        const mapped: AnchoredPlace[] = (response.places ?? [])
          .filter(
            (p): p is PlaceResult & { id: string; location: { lat: () => number; lng: () => number } } =>
              p.location != null && typeof p.id === 'string'
          )
          .map((p) => ({
            placeId: p.id,
            name: p.displayName ?? 'Unnamed location',
            address: p.formattedAddress ?? '',
            lat: p.location.lat(),
            lng: p.location.lng(),
            googleMapsUri: p.googleMapsURI ?? undefined,
          }));

        setPlaces(mapped);
        setSelectedId(null);

        if (map && coreLib && mapped.length > 0) {
          if (mapped.length === 1) {
            map.panTo({ lat: mapped[0].lat, lng: mapped[0].lng });
            map.setZoom(12);
          } else {
            const bounds = new coreLib.LatLngBounds();
            for (const item of mapped) {
              bounds.extend({ lat: item.lat, lng: item.lng });
            }
            map.fitBounds(bounds, 64);
          }
        }
      })
      .catch((err: unknown) => {
        if (cancelled || currentRequestId !== requestIdRef.current) return;
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          setSearchError(
            'Google Maps search quota reached. Please try again later or adjust your project billing.'
          );
        } else {
          setSearchError(
            'Unable to search real-world locations right now. Please try another search or retry.'
          );
        }
        setPlaces([]);
        setSelectedId(null);
      })
      .finally(() => {
        if (!cancelled && currentRequestId === requestIdRef.current) {
          setIsSearching(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeQuery, placesLib, coreLib, map, retryCount]);

  const handleSelectPlace = useCallback(
    (place: AnchoredPlace) => {
      setSelectedId(place.placeId);
      if (map) {
        map.panTo({ lat: place.lat, lng: place.lng });
      }
    },
    [map]
  );

  if (
    loadingStatus === APILoadingStatus.FAILED ||
    loadingStatus === APILoadingStatus.AUTH_FAILURE
  ) {
    return (
      <div className="flex h-[440px] flex-col items-center justify-center rounded-xl border border-[#141619]/[0.1] bg-[#EAECEF] px-6 text-center">
        <MapPin className="h-6 w-6 text-[#525866]" aria-hidden="true" />
        <p className="mt-3 text-sm font-semibold text-[#141619]">
          Google Maps could not be loaded
        </p>
        <p className="mt-1 max-w-sm text-xs text-[#525866]">
          Please verify that your Maps API key and Places API (New) permissions are active.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
      {/* Verified locations list */}
      <div className="flex flex-col gap-3 lg:col-span-4">
        <div className="flex items-center justify-between text-xs text-[#525866]">
          <span className="font-medium text-[#141619]">
            {isSearching
              ? 'Searching real-world places…'
              : places.length > 0
                ? `${places.length} matching places`
                : 'No places loaded yet'}
          </span>
          {searchError && (
            <button
              type="button"
              onClick={() => setRetryCount((n) => n + 1)}
              className="font-medium text-[#1D4ED8] hover:underline cursor-pointer"
            >
              Retry
            </button>
          )}
        </div>

        {searchError && (
          <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            {searchError}
          </p>
        )}

        {isSearching ? (
          <div className="space-y-2.5">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-[88px] animate-pulse rounded-lg border border-[#141619]/[0.07] bg-white"
              />
            ))}
          </div>
        ) : places.length === 0 && !searchError ? (
          <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-[#141619]/[0.08] bg-white px-5 py-10 text-center">
            <p className="text-sm font-medium text-[#141619]">No matching places found</p>
            <p className="mt-1 text-xs text-[#525866]">
              Try searching for a coastal cliff, historic district, desert ridge, or city neighborhood.
            </p>
          </div>
        ) : (
          <ul className="flex flex-col gap-2.5 max-h-[440px] overflow-y-auto pr-1">
            {places.map((place) => {
              const isSelected = selectedId === place.placeId;
              const isAnchored = anchoredPlace?.placeId === place.placeId;
              return (
                <li
                  key={place.placeId}
                  className={`rounded-lg border p-3.5 transition-colors ${
                    isSelected || isAnchored
                      ? 'border-[#1D4ED8] bg-white'
                      : 'border-[#141619]/[0.09] bg-white hover:border-[#141619]/25'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectPlace(place)}
                    className="w-full text-left cursor-pointer"
                  >
                    <p className="text-sm font-semibold text-[#141619]">{place.name}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#525866]">
                      {place.address}
                    </p>
                    <p className="mt-1 text-[11px] text-[#6B7280] tabular-nums">
                      {formatCoordinates(place.lat, place.lng)}
                      {isAnchored ? ' · Anchored to story' : ''}
                    </p>
                  </button>
                  <div className="mt-2.5 flex items-center gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() => onAnchorPlace(place)}
                      className="font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                    >
                      {isAnchored ? 'Anchored' : 'Anchor story'}
                    </button>
                    {place.googleMapsUri && (
                      <a
                        href={place.googleMapsUri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#525866] hover:text-[#141619] hover:underline"
                      >
                        <span>View map</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Interactive Google Map */}
      <div className="lg:col-span-8">
        <div className="h-[440px] w-full overflow-hidden rounded-xl border border-[#141619]/[0.1] bg-[#EAECEF]">
          <GoogleMap
            defaultCenter={{ lat: 57.15, lng: -4.15 }}
            defaultZoom={4}
            mapId="DEMO_MAP_ID"
            gestureHandling="cooperative"
            disableDefaultUI={false}
            streetViewControl={false}
            mapTypeControl={false}
            internalUsageAttributionIds={MAPS_ATTRIBUTION_IDS}
            className="h-full w-full"
          >
            {places.map((place) => (
              <PlaceMarkerItem
                key={place.placeId}
                place={place}
                isSelected={selectedId === place.placeId}
                isAnchored={anchoredPlace?.placeId === place.placeId}
                onSelect={handleSelectPlace}
                onClose={() => setSelectedId(null)}
                onAnchor={onAnchorPlace}
                onAnchorAndRewrite={onAnchorAndRewrite}
              />
            ))}
          </GoogleMap>
        </div>
      </div>
    </div>
  );
}

export function SettingAtlas({
  suggestedQuery,
  anchoredPlace,
  onAnchorPlace,
  onAnchorAndRewrite,
}: SettingAtlasProps) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  const [searchInput, setSearchInput] = useState(suggestedQuery);
  const [activeQuery, setActiveQuery] = useState(suggestedQuery);
  const [isPendingSubmit, setIsPendingSubmit] = useState(false);

  // Sync query when a new scene analysis arrives
  useEffect(() => {
    if (suggestedQuery.trim()) {
      setSearchInput(suggestedQuery);
      setActiveQuery(suggestedQuery);
    }
  }, [suggestedQuery]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleaned = searchInput.trim();
    if (!cleaned) return;
    setIsPendingSubmit(true);
    setActiveQuery(cleaned);
    window.setTimeout(() => setIsPendingSubmit(false), 300);
  };

  return (
    <section
      id="atlas"
      aria-labelledby="atlas-heading"
      className="scroll-mt-20 border-t border-[#141619]/[0.09] pt-14"
    >
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1.5">
          <h2
            id="atlas-heading"
            className="font-display text-2xl font-medium tracking-tight text-[#141619] md:text-3xl"
          >
            Setting Atlas
          </h2>
          <p className="max-w-xl text-sm leading-relaxed text-[#525866]">
            Explore real-world landscapes matching the mood of your photograph, powered by Google Maps. Anchor any location to ground your next draft.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex w-full items-center gap-2 md:max-w-lg"
          role="search"
          aria-label="Search real-world story settings"
        >
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search landscapes, cities, or landmarks"
              aria-label="Location search query"
              className="min-h-[42px] w-full rounded-lg border border-[#141619]/[0.12] bg-white pr-3 pl-9 text-sm text-[#141619] placeholder:text-[#8B919E]"
            />
          </div>
          <button
            type="submit"
            disabled={!searchInput.trim() || isPendingSubmit}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[#141619]/[0.14] bg-white px-4 text-sm font-medium text-[#141619] transition-colors hover:bg-[#EAECEF] disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            {isPendingSubmit ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <span>Search</span>
            )}
          </button>
        </form>
      </div>

      {!apiKey ? (
        <div className="flex h-[320px] flex-col items-center justify-center rounded-xl border border-[#141619]/[0.09] bg-white px-6 text-center">
          <MapPin className="h-6 w-6 text-[#525866]" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-[#141619]">
            Maps API key not configured
          </p>
          <p className="mt-1 max-w-md text-xs leading-relaxed text-[#525866]">
            Enable Google Maps Platform to search and pin real-world settings directly alongside your story drafts.
          </p>
        </div>
      ) : (
        <APIProvider
          apiKey={apiKey}
          language="en"
          region="US"
        >
          <AtlasInner
            suggestedQuery={suggestedQuery}
            activeQuery={activeQuery}
            anchoredPlace={anchoredPlace}
            onAnchorPlace={onAnchorPlace}
            onAnchorAndRewrite={onAnchorAndRewrite}
          />
        </APIProvider>
      )}
    </section>
  );
}
