import type { Incident, ResponderUnit, RoadEdge, RoadNode, UserProfile } from '@/types'

export const demoUsers: UserProfile[] = [
  {
    id: 'user-dispatcher',
    name: 'Demo Dispatcher',
    email: 'dispatcher@sentinel.local',
    password: 'dispatcher123',
    role: 'dispatcher'
  },
  {
    id: 'user-responder',
    name: 'Demo Responder',
    email: 'responder@sentinel.local',
    password: 'responder123',
    role: 'responder'
  }
]

export const roadNodes: RoadNode[] = [
  { id: 'Central EMS', label: 'Central EMS', x: 50, y: 50, lat: 13.0827, lng: 80.2707 },
  { id: 'North Junction', label: 'North Junction', x: 26, y: 22, lat: 13.103, lng: 80.248 },
  { id: 'City Hospital', label: 'City Hospital', x: 72, y: 18, lat: 13.0989, lng: 80.2915 },
  { id: 'Market Circle', label: 'Market Circle', x: 32, y: 54, lat: 13.0725, lng: 80.2452 },
  { id: 'Lake Road', label: 'Lake Road', x: 78, y: 48, lat: 13.0702, lng: 80.3021 },
  { id: 'Airport Road', label: 'Airport Road', x: 20, y: 82, lat: 13.0098, lng: 80.2056 },
  { id: 'Tech Park', label: 'Tech Park', x: 56, y: 80, lat: 12.9896, lng: 80.2484 },
  { id: 'East Bypass', label: 'East Bypass', x: 88, y: 76, lat: 13.0303, lng: 80.3106 }
]

export const roadEdges: RoadEdge[] = [
  { from: 'Central EMS', to: 'North Junction', minutes: 7 },
  { from: 'Central EMS', to: 'Market Circle', minutes: 5 },
  { from: 'Central EMS', to: 'Lake Road', minutes: 8 },
  { from: 'North Junction', to: 'City Hospital', minutes: 6 },
  { from: 'North Junction', to: 'Market Circle', minutes: 4 },
  { from: 'City Hospital', to: 'Lake Road', minutes: 5 },
  { from: 'Market Circle', to: 'Airport Road', minutes: 9 },
  { from: 'Market Circle', to: 'Tech Park', minutes: 7 },
  { from: 'Lake Road', to: 'Tech Park', minutes: 4 },
  { from: 'Lake Road', to: 'East Bypass', minutes: 6 },
  { from: 'Airport Road', to: 'Tech Park', minutes: 5 },
  { from: 'Tech Park', to: 'East Bypass', minutes: 4 }
]

export const incidentTypes = [
  'Accident',
  'Cardiac Emergency',
  'Fire Rescue',
  'Trauma',
  'Public Safety',
  'Neonatal Transfer',
  'Stroke Alert'
]

export const seedUnits: ResponderUnit[] = [
  {
    id: 'AMB-01',
    callSign: 'Alpha 01',
    team: 'Advanced Life Support',
    baseLocation: 'Central EMS',
    status: 'available',
    capabilities: ['ALS', 'Cardiac', 'Trauma']
  },
  {
    id: 'AMB-02',
    callSign: 'Bravo 12',
    team: 'Rapid Response',
    baseLocation: 'North Junction',
    status: 'available',
    capabilities: ['BLS', 'Accident', 'Public Safety']
  },
  {
    id: 'AMB-03',
    callSign: 'Charlie 07',
    team: 'Critical Care Transport',
    baseLocation: 'Lake Road',
    status: 'available',
    capabilities: ['ICU', 'Neonatal', 'Stroke']
  },
  {
    id: 'AMB-04',
    callSign: 'Delta 04',
    team: 'Standby Unit',
    baseLocation: 'Airport Road',
    status: 'maintenance',
    capabilities: ['Backup', 'BLS']
  }
]

export const seedIncidents: Incident[] = [
  {
    id: 'INC-1001',
    location: 'City Hospital',
    type: 'Cardiac Emergency',
    severity: 'Critical',
    notes: 'Patient requires immediate transfer support.',
    reportedAt: Date.now() - 1000 * 60 * 11,
    status: 'queued'
  },
  {
    id: 'INC-1002',
    location: 'Airport Road',
    type: 'Accident',
    severity: 'Moderate',
    notes: 'Two vehicles involved near the service lane.',
    reportedAt: Date.now() - 1000 * 60 * 7,
    status: 'queued'
  },
  {
    id: 'INC-1003',
    location: 'Tech Park',
    type: 'Public Safety',
    severity: 'Low',
    notes: 'Responder requested for crowd support.',
    reportedAt: Date.now() - 1000 * 60 * 3,
    status: 'queued'
  }
]
