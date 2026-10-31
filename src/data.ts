import type { Lang } from './i18n'
// All fake data for the prototype. Coordinates are approximate real Karachi lat/lng, used only for fares.

// kind = content category for content-oriented navigation (paper strategy 3)
export type PlaceKind = 'saved' | 'shopping' | 'travel' | 'seaside' | 'landmark' | 'area'
export interface Place { id: string; name: string; area: string; lat: number; lng: number; kind: PlaceKind }

export const PLACES: Place[] = [
  { id: 'home', name: 'Home', area: 'Block 13, Gulshan-e-Iqbal', lat: 24.918, lng: 67.097, kind: 'saved' },
  { id: 'work', name: 'Work', area: 'I.I. Chundrigar Road', lat: 24.849, lng: 67.005, kind: 'saved' },
  { id: 'dolmen', name: 'Dolmen Mall Clifton', area: 'Clifton Block 4', lat: 24.803, lng: 67.030, kind: 'shopping' },
  { id: 'airport', name: 'Jinnah International Airport', area: 'Airport Road', lat: 24.901, lng: 67.168, kind: 'travel' },
  { id: 'saddar', name: 'Saddar', area: 'Empress Market, Saddar', lat: 24.856, lng: 67.022, kind: 'area' },
  { id: 'tariq-road', name: 'Tariq Road', area: 'PECHS Block 2', lat: 24.872, lng: 67.058, kind: 'shopping' },
  { id: 'lucky-one', name: 'Lucky One Mall', area: 'Rashid Minhas Road', lat: 24.933, lng: 67.087, kind: 'shopping' },
  { id: 'clifton-beach', name: 'Clifton Beach', area: 'Sea View, DHA', lat: 24.788, lng: 67.031, kind: 'seaside' },
  { id: 'boat-basin', name: 'Boat Basin', area: 'Clifton Block 5', lat: 24.817, lng: 67.028, kind: 'seaside' },
  { id: 'cantt-station', name: 'Karachi Cantt Station', area: 'Dr. Daudpota Road', lat: 24.842, lng: 67.041, kind: 'travel' },
  { id: 'port-grand', name: 'Port Grand', area: 'Native Jetty Bridge', lat: 24.845, lng: 66.994, kind: 'seaside' },
  { id: 'frere-hall', name: 'Frere Hall', area: 'Civil Lines', lat: 24.847, lng: 67.033, kind: 'landmark' },
  { id: 'mazar', name: 'Mazar-e-Quaid', area: 'M.A. Jinnah Road', lat: 24.875, lng: 67.041, kind: 'landmark' },
  { id: 'ku', name: 'University of Karachi', area: 'University Road', lat: 24.941, lng: 67.121, kind: 'landmark' },
  { id: 'zamzama', name: 'Zamzama Park', area: 'DHA Phase 5', lat: 24.812, lng: 67.041, kind: 'seaside' },
  { id: 'bahadurabad', name: 'Bahadurabad Chowrangi', area: 'Bahadurabad', lat: 24.882, lng: 67.068, kind: 'area' },
  { id: 'nazimabad', name: 'Nazimabad No. 7', area: 'Nazimabad', lat: 24.910, lng: 67.029, kind: 'area' },
]

// Only reachable through the location-permission flow; not listed in search.
export const CURRENT: Place = { id: 'current', name: 'Current location', area: 'Near Nursery, Shahrah-e-Faisal', lat: 24.861, lng: 67.064, kind: 'saved' }

export const SAVED = ['home', 'work', 'dolmen', 'airport', 'saddar']

// Urdu areas shown under each place name
export const AREA_UR: Record<string, string> = {
  home: 'بلاک 13، گلشنِ اقبال', work: 'آئی آئی چندریگر روڈ', current: 'نرسری کے قریب، شاہراہِ فیصل', dolmen: 'کلفٹن بلاک 4',
  airport: 'ایئرپورٹ روڈ', saddar: 'ایمپریس مارکیٹ، صدر', 'tariq-road': 'پی ای سی ایچ ایس بلاک 2', 'lucky-one': 'راشد منہاس روڈ',
  'clifton-beach': 'سی ویو، ڈی ایچ اے', 'boat-basin': 'کلفٹن بلاک 5', 'cantt-station': 'ڈاکٹر داؤد پوتا روڈ',
  'port-grand': 'نیٹیو جیٹی برج', 'frere-hall': 'سول لائنز', mazar: 'ایم اے جناح روڈ', ku: 'یونیورسٹی روڈ',
  zamzama: 'ڈی ایچ اے فیز 5', bahadurabad: 'بہادرآباد', nazimabad: 'ناظم آباد',
}

// Urdu place names (used for the Urdu UI and for matching Urdu voice input)
export const PLACE_UR: Record<string, string> = {
  home: 'گھر', work: 'دفتر', current: 'موجودہ مقام', dolmen: 'ڈولمن مال کلفٹن', airport: 'جناح انٹرنیشنل ایئرپورٹ', saddar: 'صدر',
  'tariq-road': 'طارق روڈ', 'lucky-one': 'لکی ون مال', 'clifton-beach': 'کلفٹن بیچ', 'boat-basin': 'بوٹ بیسن',
  'cantt-station': 'کراچی کینٹ اسٹیشن', 'port-grand': 'پورٹ گرینڈ', 'frere-hall': 'فریئر ہال', mazar: 'مزارِ قائد',
  ku: 'جامعہ کراچی', zamzama: 'زمزمہ پارک', bahadurabad: 'بہادرآباد چورنگی', nazimabad: 'ناظم آباد نمبر 7',
}

// Seeded "past trips" so personal suggestions (paper strategy 1, user-specific suggestions) have something to rank.
// Deliberately avoids every task destination, so suggestions never shortcut a task.
export const PAST_TRIPS: { pickup: string; destination: string }[] = [
  { pickup: 'home', destination: 'bahadurabad' }, { pickup: 'home', destination: 'nazimabad' },
  { pickup: 'home', destination: 'bahadurabad' }, { pickup: 'work', destination: 'ku' },
  { pickup: 'home', destination: 'zamzama' }, { pickup: 'home', destination: 'bahadurabad' },
  { pickup: 'home', destination: 'nazimabad' }, { pickup: 'home', destination: 'mazar' },
]

// Family contacts for "Share trip" (paper strategy 7 trust + the family support older adults rely on, Table 1)
export const CONTACTS = [
  { id: 'son', name: 'Ahmed', ur: 'احمد' },
  { id: 'daughter', name: 'Sana', ur: 'ثنا' },
  { id: 'wife', name: 'Rubina', ur: 'روبینہ' },
] as const
export type ContactId = typeof CONTACTS[number]['id']
export const contact = (id: string | null) => CONTACTS.find(c => c.id === id)

export const SCHEDULES = ['now', '30', '60', 'tomorrow-9'] as const
export type Schedule = typeof SCHEDULES[number]

export const RIDE_PIN = '4821'

export const place = (id: string | null) => (id === 'current' ? CURRENT : PLACES.find(p => p.id === id))

export type RideTypeId = 'bike' | 'mini' | 'ac'
export const RIDE_TYPES: { id: RideTypeId; name: string; seats: string; icon: 'bike' | 'car'; base: number; perKm: number; eta: number }[] = [
  { id: 'bike', name: 'Bike', seats: '1 seat', icon: 'bike', base: 80, perKm: 22, eta: 3 },
  { id: 'mini', name: 'Mini', seats: '3 seats', icon: 'car', base: 150, perKm: 38, eta: 5 },
  { id: 'ac', name: 'AC Car', seats: '4 seats · Air-conditioned', icon: 'car', base: 220, perKm: 55, eta: 7 },
]

export const DRIVERS: Record<RideTypeId, { name: string; ur: string; plate: string; rating: string }> = {
  bike: { name: 'Imran Ali', ur: 'عمران علی', plate: 'KHI-4521', rating: '4.8' },
  mini: { name: 'Asif Khan', ur: 'آصف خان', plate: 'BRK-217', rating: '4.7' },
  ac: { name: 'Faisal Ahmed', ur: 'فیصل احمد', plate: 'AFR-889', rating: '4.9' },
}

function km(a: Place, b: Place) {
  const r = Math.PI / 180
  const dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2
  return 6371 * 2 * Math.asin(Math.sqrt(h)) * 1.3 // road factor
}

export function fare(from: string | null, to: string | null, type: RideTypeId) {
  const a = place(from), b = place(to), t = RIDE_TYPES.find(r => r.id === type)!
  if (!a || !b) return 0
  return Math.round((t.base + km(a, b) * t.perKm) / 10) * 10
}

export const pkr = (n: number, lang: Lang = 'en') => (lang === 'ur' ? `${n.toLocaleString('en-PK')} روپے` : `Rs ${n.toLocaleString('en-PK')}`)

// Localised display helpers. Urdu reads right-to-left, so the route arrow flips.
export const placeName = (id: string | null, lang: Lang) => (lang === 'ur' && id && PLACE_UR[id]) || place(id)?.name || '—'
export const placeArea = (id: string | null, lang: Lang) => (lang === 'ur' && id && AREA_UR[id]) || place(id)?.area || ''
export const arrow = (lang: Lang) => (lang === 'ur' ? '←' : '→')
export const nameIn = (o: { name: string; ur?: string }, lang: Lang) => (lang === 'ur' && o.ur) || o.name

// Simulated minutes pass SIM_SPEED times faster than real time (ETA 5 min at speed 4 = 75 s).
export const SIM_SPEED = 4
export const DRIVER_SEARCH_MS = 2500

// Error ids; the copy (Standard "a" and plain-language "b", English and Urdu) lives in i18n.ts as 'err.<id>.a|b'.
export const ERROR_IDS = ['err-same-place', 'err-no-results', 'err-no-ride', 'err-no-dest', 'err-promo', 'err-location-denied', 'err-add-stop'] as const
export type ErrorId = typeof ERROR_IDS[number]
