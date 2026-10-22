// ─── STUDY TASKS ─── Edit freely. `goal` runs on every ride-state change; returning true ends the task as completed.
// Place ids are in data.ts (PLACES). Ride types: 'bike' | 'mini' | 'ac'.
import type { Ride } from './ui'

export type TaskId = 'T1' | 'T2' | 'T3'
export type TaskSet = 1 | 2
export interface Task { id: TaskId; instruction: string; goal: (r: Ride) => boolean }

const booked = (r: Ride, pickup: string, dest: string, type: Ride['rideType']) =>
  r.status === 'booked' && r.pickup === pickup && r.destination === dest && r.rideType === type

const bookedAfterChange = (r: Ride, pickup: string, first: string, final: string) =>
  booked(r, pickup, final, 'bike') && r.destHistory.includes(first)

const cancelledAfterDriver = (r: Ride, dest: string) =>
  r.status === 'cancelled' && r.driverAssigned && r.destination === dest && r.rideType === 'ac'

export const TASK_SETS: Record<TaskSet, Task[]> = {
  1: [
    { id: 'T1', instruction: 'Book a Mini from Home to Dolmen Mall Clifton.', goal: r => booked(r, 'home', 'dolmen', 'mini') },
    {
      id: 'T2', instruction: 'Book a Bike from Work to Saddar. Before you confirm, change the destination to Tariq Road, then confirm the ride.',
      goal: r => bookedAfterChange(r, 'work', 'saddar', 'tariq-road'),
    },
    {
      id: 'T3', instruction: 'Book an AC Car to Jinnah International Airport. When a driver has been assigned, cancel the ride.',
      goal: r => cancelledAfterDriver(r, 'airport'),
    },
  ],
  2: [
    { id: 'T1', instruction: 'Book a Mini from Home to Lucky One Mall.', goal: r => booked(r, 'home', 'lucky-one', 'mini') },
    {
      id: 'T2', instruction: 'Book a Bike from Work to Clifton Beach. Before you confirm, change the destination to Boat Basin, then confirm the ride.',
      goal: r => bookedAfterChange(r, 'work', 'clifton-beach', 'boat-basin'),
    },
    {
      id: 'T3', instruction: 'Book an AC Car to Karachi Cantt Station. When a driver has been assigned, cancel the ride.',
      goal: r => cancelledAfterDriver(r, 'cantt-station'),
    },
  ],
}
