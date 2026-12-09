type KakaoPlace = {
  id: string
  place_url: string
  place_name: string
  address_name: string
  road_address_name: string
  x: string
  y: string
}

type KakaoAddress = {
  address_name: string
  road_address: { building_name: string; address_name: string } | null
  x: string
  y: string
}

export type DiaryPlaceReference = {
  id: string | null
  url: string | null
  keyword: string
}

export type DiaryPlaceResult = Omit<DiaryPlaceReference, 'keyword'> & {
  name: string
  address: string
  x: string
  y: string
}

type SearchCallback<T> = (results: T[], status: string, pagination?: { hasNextPage: boolean }) => void
type LatLng = object
type KakaoMap = object

type KakaoMaps = {
  load: (callback: () => void) => void
  LatLng: new (latitude: number, longitude: number) => LatLng
  Map: new (container: HTMLElement, options: { center: LatLng; level: number }) => KakaoMap
  Marker: new (options: { map: KakaoMap; position: LatLng }) => { setMap: (map: KakaoMap | null) => void }
  event: {
    addListener: (map: KakaoMap, type: 'tilesloaded', callback: () => void) => void
    removeListener: (map: KakaoMap, type: 'tilesloaded', callback: () => void) => void
  }
  services: {
    Places: new () => { keywordSearch: (keyword: string, callback: SearchCallback<KakaoPlace>, options?: { page: number }) => void }
    Geocoder: new () => { addressSearch: (keyword: string, callback: SearchCallback<KakaoAddress>) => void }
    Status: { OK: string; ZERO_RESULT: string }
  }
}

const timeoutMs = 10_000
const sdkUrl = 'https://dapi.kakao.com/v2/maps/sdk.js'
let sdkRequest: Promise<KakaoMaps> | undefined

function getMaps() {
  return (window as Window & { kakao?: { maps?: KakaoMaps } }).kakao?.maps
}

export function loadKakaoMaps(): Promise<KakaoMaps> {
  const ready = getMaps()
  if (ready?.services && ready.Map) return Promise.resolve(ready)
  if (sdkRequest) return sdkRequest

  const existing = Array.from(document.scripts).find((script) => script.src.split('?')[0] === sdkUrl)
  const key = import.meta.env.VITE_KAKAO_MAP_JS_KEY?.trim()
  if (!ready && !existing && !key) return Promise.reject(new Error('Kakao Maps JavaScript key is missing'))

  sdkRequest = new Promise<KakaoMaps>((resolve, reject) => {
    const script = existing ?? document.createElement('script')
    const timer = window.setTimeout(fail, timeoutMs)

    function cleanup() {
      window.clearTimeout(timer)
      script.removeEventListener('load', initialize)
      script.removeEventListener('error', fail)
    }

    function fail() {
      cleanup()
      if (!existing && !getMaps()) script.remove()
      reject(new Error('Kakao Maps SDK could not be loaded'))
    }

    function initialize() {
      const maps = getMaps()
      if (!maps?.load) {
        fail()
        return
      }
      try {
        maps.load(() => {
          if (!maps.services || !maps.Map) {
            fail()
            return
          }
          cleanup()
          resolve(maps)
        })
      } catch {
        fail()
      }
    }

    if (ready) {
      initialize()
    } else {
      script.addEventListener('load', initialize)
      script.addEventListener('error', fail)
      if (!existing) {
        script.src = `${sdkUrl}?appkey=${encodeURIComponent(key)}&libraries=services&autoload=false`
        script.async = true
        document.head.append(script)
      }
    }
  }).catch((error: unknown) => {
    if (!getMaps() && !existing) sdkRequest = undefined
    throw error
  })
  return sdkRequest
}

function search<T>(run: (callback: SearchCallback<T>) => void, status: KakaoMaps['services']['Status']) {
  return new Promise<{ results: T[]; hasNextPage: boolean }>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error('Kakao Maps search timed out')), timeoutMs)
    try {
      run((results, resultStatus, pagination) => {
        window.clearTimeout(timer)
        if (resultStatus === status.OK) resolve({ results, hasNextPage: pagination?.hasNextPage ?? false })
        else if (resultStatus === status.ZERO_RESULT) resolve({ results: [], hasNextPage: false })
        else reject(new Error('Kakao Maps search failed'))
      })
    } catch (error) {
      window.clearTimeout(timer)
      reject(error)
    }
  })
}

function toDiaryPlace(place: KakaoPlace): DiaryPlaceResult {
  return {
    id: place.id,
    url: place.place_url,
    name: place.place_name,
    address: place.road_address_name || place.address_name,
    x: place.x,
    y: place.y,
  }
}

export async function findDiaryPlace(keyword: string, id: string, signal: AbortSignal): Promise<DiaryPlaceResult | null> {
  const { services } = await loadKakaoMaps()
  const places = new services.Places()
  for (let page = 1; ; page += 1) {
    signal.throwIfAborted()
    const { results, hasNextPage } = await search<KakaoPlace>(
      (callback) => places.keywordSearch(keyword, callback, { page }),
      services.Status,
    )
    signal.throwIfAborted()
    const match = results.find((place) => place.id === id)
    if (match) return toDiaryPlace(match)
    if (!hasNextPage) return null
  }
}

export async function searchDiaryPlaces(keyword: string): Promise<DiaryPlaceResult[]> {
  const { services } = await loadKakaoMaps()
  const { results: places } = await search<KakaoPlace>((callback) => new services.Places().keywordSearch(keyword, callback), services.Status)
  if (places.length) return places.map(toDiaryPlace)

  const { results: addresses } = await search<KakaoAddress>((callback) => new services.Geocoder().addressSearch(keyword, callback), services.Status)
  return addresses.map((address) => ({
    id: null,
    url: null,
    name: address.road_address?.building_name || '',
    address: address.road_address?.address_name || address.address_name,
    x: address.x,
    y: address.y,
  }))
}
