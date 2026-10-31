// ─── STUDY TASKS ─── Edit freely. `goal` runs on every ride-state change; returning true ends the task as completed.
// Place ids are in data.ts (PLACES). Ride types: 'bike' | 'mini' | 'ac'.
import type { Ride } from './ui'

export type TaskId = 'T1' | 'T2' | 'T3' | 'T4'
export type TaskSet = 1 | 2
export interface Task { id: TaskId; instruction: string; ur: string; goal: (r: Ride) => boolean }

const booked = (r: Ride, pickup: string, dest: string, type: Ride['rideType']) =>
  r.status === 'booked' && r.pickup === pickup && r.destination === dest && r.rideType === type

const bookedAfterChange = (r: Ride, pickup: string, first: string, final: string) =>
  booked(r, pickup, final, 'bike') && r.destHistory.includes(first)

const cancelledAfterDriver = (r: Ride, dest: string) =>
  r.status === 'cancelled' && r.driverAssigned && r.destination === dest && r.rideType === 'ac'

// T4: multi-step, high cognitive load – schedule for later AND share with family (layers, disclosure, trust)
const scheduledShared = (r: Ride, pickup: string, dest: string, type: Ride['rideType'], who: string) =>
  booked(r, pickup, dest, type) && r.scheduledFor === 'tomorrow-9' && r.sharedWith === who

export const TASK_SETS: Record<TaskSet, Task[]> = {
  1: [
    { id: 'T1', instruction: 'Book a Mini from Home to Dolmen Mall Clifton.',
      ur: 'گھر سے ڈولمن مال کلفٹن تک ایک منی بُک کریں۔', goal: r => booked(r, 'home', 'dolmen', 'mini') },
    {
      id: 'T2', instruction: 'Book a Bike from Work to Saddar. Before you confirm, change the destination to Tariq Road, then confirm the ride.',
      ur: 'دفتر سے صدر تک ایک بائیک بُک کریں۔ تصدیق سے پہلے منزل بدل کر طارق روڈ کریں، پھر سواری کی تصدیق کریں۔',
      goal: r => bookedAfterChange(r, 'work', 'saddar', 'tariq-road'),
    },
    {
      id: 'T3', instruction: 'Book an AC Car to Jinnah International Airport. When a driver has been assigned, cancel the ride.',
      ur: 'جناح انٹرنیشنل ایئرپورٹ کے لیے ایک اے سی کار بُک کریں۔ جب ڈرائیور مل جائے تو سواری منسوخ کر دیں۔',
      goal: r => cancelledAfterDriver(r, 'airport'),
    },
    {
      id: 'T4', instruction: 'Book an AC Car from Work to Port Grand for tomorrow at 9:00 AM, and share the trip with your son Ahmed.',
      ur: 'دفتر سے پورٹ گرینڈ تک کل صبح 9 بجے کے لیے ایک اے سی کار بُک کریں، اور سفر اپنے بیٹے احمد کو بتا دیں۔',
      goal: r => scheduledShared(r, 'work', 'port-grand', 'ac', 'son'),
    },
  ],
  2: [
    { id: 'T1', instruction: 'Book a Mini from Home to Lucky One Mall.',
      ur: 'گھر سے لکی ون مال تک ایک منی بُک کریں۔', goal: r => booked(r, 'home', 'lucky-one', 'mini') },
    {
      id: 'T2', instruction: 'Book a Bike from Work to Clifton Beach. Before you confirm, change the destination to Boat Basin, then confirm the ride.',
      ur: 'دفتر سے کلفٹن بیچ تک ایک بائیک بُک کریں۔ تصدیق سے پہلے منزل بدل کر بوٹ بیسن کریں، پھر سواری کی تصدیق کریں۔',
      goal: r => bookedAfterChange(r, 'work', 'clifton-beach', 'boat-basin'),
    },
    {
      id: 'T3', instruction: 'Book an AC Car to Karachi Cantt Station. When a driver has been assigned, cancel the ride.',
      ur: 'کراچی کینٹ اسٹیشن کے لیے ایک اے سی کار بُک کریں۔ جب ڈرائیور مل جائے تو سواری منسوخ کر دیں۔',
      goal: r => cancelledAfterDriver(r, 'cantt-station'),
    },
    {
      id: 'T4', instruction: 'Book a Mini from Home to Frere Hall for tomorrow at 9:00 AM, and share the trip with your daughter Sana.',
      ur: 'گھر سے فریئر ہال تک کل صبح 9 بجے کے لیے ایک منی بُک کریں، اور سفر اپنی بیٹی ثنا کو بتا دیں۔',
      goal: r => scheduledShared(r, 'home', 'frere-hall', 'mini', 'daughter'),
    },
  ],
}
