export type Role = 'dispatcher' | 'responder'

export type Severity = 'Critical' | 'Moderate' | 'Low'

export type IncidentStatus = 'queued' | 'dispatched' | 'resolved'

export type UnitStatus = 'available' | 'assigned' | 'maintenance'

export type UserProfile = {
  id: string
  name: string
  email: string
  password: string
  role: Role
}

export type Incident = {
  id: string
  location: string
  type: string
  severity: Severity
  notes: string
  reportedAt: number
  status: IncidentStatus
  assignedUnitId?: string
  assignedUnitName?: string
  route?: RouteResult
}

export type RouteResult = {
  source: string
  target: string
  path: string[]
  totalMinutes: number
  traditionalMinutes: number
  reducedMinutes: number
  etaLabel: string
}

export type RoadNode = {
  id: string
  label: string
  x: number
  y: number
  lat: number
  lng: number
}

export type RoadEdge = {
  from: string
  to: string
  minutes: number
}

export type ResponderUnit = {
  id: string
  callSign: string
  team: string
  baseLocation: string
  status: UnitStatus
  capabilities: string[]
}
