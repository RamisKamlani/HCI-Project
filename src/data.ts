// All fake data for the prototype. Coordinates are approximate real Karachi lat/lng, used only for fares.

export interface Place { id: string; name: string; area: string; lat: number; lng: number }

export const PLACES: Place[] = [
  { id: 'home', name: 'Home', area: 'Block 13, Gulshan-e-Iqbal', lat: 24.918, lng: 67.097 },
  { id: 'work', name: 'Work', area: 'I.I. Chundrigar Road', lat: 24.849, lng: 67.005 },
  { id: 'dolmen', name: 'Dolmen Mall Clifton', area: 'Clifton Block 4', lat: 24.803, lng: 67.030 },
  { id: 'airport', name: 'Jinnah International Airport', area: 'Airport Road', lat: 24.901, lng: 67.168 },
  { id: 'saddar', name: 'Saddar', area: 'Empress Market, Saddar', lat: 24.856, lng: 67.022 },
  { id: 'tariq-road', name: 'Tariq Road', area: 'PECHS Block 2', lat: 24.872, lng: 67.058 },
  { id: 'lucky-one', name: 'Lucky One Mall', area: 'Rashid Minhas Road', lat: 24.933, lng: 67.087 },
  { id: 'clifton-beach', name: 'Clifton Beach', area: 'Sea View, DHA', lat: 24.788, lng: 67.031 },
  { id: 'boat-basin', name: 'Boat Basin', area: 'Clifton Block 5', lat: 24.817, lng: 67.028 },
  { id: 'cantt-station', name: 'Karachi Cantt Station', area: 'Dr. Daudpota Road', lat: 24.842, lng: 67.041 },
  { id: 'port-grand', name: 'Port Grand', area: 'Native Jetty Bridge', lat: 24.845, lng: 66.994 },
  { id: 'frere-hall', name: 'Frere Hall', area: 'Civil Lines', lat: 24.847, lng: 67.033 },
  { id: 'mazar', name: 'Mazar-e-Quaid', area: 'M.A. Jinnah Road', lat: 24.875, lng: 67.041 },
  { id: 'ku', name: 'University of Karachi', area: 'University Road', lat: 24.941, lng: 67.121 },
  { id: 'zamzama', name: 'Zamzama Park', area: 'DHA Phase 5', lat: 24.812, lng: 67.041 },
  { id: 'bahadurabad', name: 'Bahadurabad Chowrangi', area: 'Bahadurabad', lat: 24.882, lng: 67.068 },
  { id: 'nazimabad', name: 'Nazimabad No. 7', area: 'Nazimabad', lat: 24.910, lng: 67.029 },
]

// Only reachable through the location-permission flow; not listed in search.
export const CURRENT: Place = { id: 'current', name: 'Current location', area: 'Near Nursery, Shahrah-e-Faisal', lat: 24.861, lng: 67.064 }

export const SAVED = ['home', 'work', 'dolmen', 'airport', 'saddar']

export const place = (id: string | null) => (id === 'current' ? CURRENT : PLACES.find(p => p.id === id))

export type RideTypeId = 'bike' | 'mini' | 'ac'
export const RIDE_TYPES: { id: RideTypeId; name: string; seats: string; icon: 'bike' | 'car'; base: number; perKm: number; eta: number }[] = [
  { id: 'bike', name: 'Bike', seats: '1 seat', icon: 'bike', base: 80, perKm: 22, eta: 3 },
  { id: 'mini', name: 'Mini', seats: '3 seats', icon: 'car', base: 150, perKm: 38, eta: 5 },
  { id: 'ac', name: 'AC Car', seats: '4 seats · Air-conditioned', icon: 'car', base: 220, perKm: 55, eta: 7 },
]

export const DRIVERS: Record<RideTypeId, { name: string; vehicle: string; plate: string; rating: string }> = {
  bike: { name: 'Imran Ali', vehicle: 'Honda CD 70 · Red', plate: 'KHI-4521', rating: '4.8' },
  mini: { name: 'Asif Khan', vehicle: 'Suzuki Alto · White', plate: 'BRK-217', rating: '4.7' },
  ac: { name: 'Faisal Ahmed', vehicle: 'Toyota Corolla · Silver', plate: 'AFR-889', rating: '4.9' },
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

export const pkr = (n: number) => `Rs ${n.toLocaleString('en-PK')}`

// Simulated minutes pass SIM_SPEED times faster than real time (ETA 5 min at speed 4 = 75 s).
export const SIM_SPEED = 4
export const DRIVER_SEARCH_MS = 2500

// Error copy: `a` = Standard (brief), `b` = Older-adult (plain language, says what to do next).
export const ERRORS = {
  'err-same-place': { a: "Pickup and destination can't be the same", b: 'Your pickup and destination are the same place. Please choose a different destination.' },
  'err-no-results': { a: 'No results', b: 'We could not find that place. Check the spelling, or choose from the list below.' },
  'err-no-ride': { a: 'Select a ride', b: 'Please choose a ride type (Bike, Mini or AC Car) before continuing.' },
  'err-no-dest': { a: 'Add a destination', b: 'Please choose where you want to go before continuing.' },
  'err-promo': { a: 'Invalid code', b: 'This promo code is not valid. You can still book without a promo code.' },
  'err-location-denied': { a: 'Location access denied', b: 'Location is turned off. Please choose your pickup from the list instead.' },
  'err-add-stop': { a: 'Stops unavailable', b: 'Adding a stop is not available right now. You can still book your ride.' },
} as const
export type ErrorId = keyof typeof ERRORS
