'use client'

import Script from 'next/script'
import { FormEvent, ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  Ambulance,
  CheckCircle2,
  Clock3,
  LogOut,
  MapPin,
  Navigation,
  Radio,
  Route,
  ShieldCheck,
  Siren,
  UserRound,
  Zap
} from 'lucide-react'
import { DispatchQueue } from '@/lib/dispatchQueue'
import { calculateRoute, findBestResponder } from '@/lib/roadGraph'
import {
  demoUsers,
  incidentTypes,
  roadEdges,
  roadNodes,
  seedIncidents,
  seedUnits
} from '@/lib/demoData'
import type {
  Incident,
  ResponderUnit,
  Role,
  RouteResult,
  Severity,
  UserProfile
} from '@/types'

declare global {
  interface Window {
    google?: any
  }
}

const usersKey = 'sentinel-dispatch-users'
const sessionKey = 'sentinel-dispatch-session'
const incidentsKey = 'sentinel-dispatch-incidents'
const unitsKey = 'sentinel-dispatch-units'
const googleMapsKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? ''

type LoginMode = 'login' | 'register'

type GpsPosition = {
  lat: number
  lng: number
  accuracy: number
  updatedAt: number
}

const severities: Severity[] = ['Critical', 'Moderate', 'Low']

export default function Home() {
  const watchIdRef = useRef<number | null>(null)
  const [hydrated, setHydrated] = useState(false)
  const [users, setUsers] = useState<UserProfile[]>(demoUsers)
  const [units, setUnits] = useState<ResponderUnit[]>(seedUnits)
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null)
  const [incidents, setIncidents] = useState<Incident[]>([])
  const [gpsPosition, setGpsPosition] = useState<GpsPosition | null>(null)
  const [gpsStatus, setGpsStatus] = useState('GPS not connected')
  const [isTracking, setIsTracking] = useState(false)
  const [selectedIncidentId, setSelectedIncidentId] = useState('')
  const [mode, setMode] = useState<LoginMode>('login')
  const [authError, setAuthError] = useState('')
  const [authForm, setAuthForm] = useState({
    name: '',
    email: 'dispatcher@sentinel.local',
    password: 'dispatcher123',
    role: 'dispatcher' as Role
  })
  const [requestForm, setRequestForm] = useState({
    location: 'City Hospital',
    type: 'Accident',
    severity: 'Critical' as Severity,
    notes: ''
  })

  useEffect(() => {
    const storedUsers = readStorage<UserProfile[]>(usersKey, demoUsers)
    const storedIncidents = readStorage<Incident[]>(incidentsKey, seedIncidents)
    const storedUnits = readStorage<ResponderUnit[]>(unitsKey, seedUnits)
    const storedSession = window.localStorage.getItem(sessionKey)
    const sessionUser = storedUsers.find((user) => user.id === storedSession) ?? null

    setUsers(storedUsers)
    setUnits(storedUnits)
    setIncidents(storedIncidents)
    setCurrentUser(sessionUser)
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    window.localStorage.setItem(usersKey, JSON.stringify(users))
  }, [hydrated, users])

  useEffect(() => {
    if (!hydrated) return
    window.localStorage.setItem(incidentsKey, JSON.stringify(incidents))
  }, [hydrated, incidents])

  useEffect(() => {
    if (!hydrated) return
    window.localStorage.setItem(unitsKey, JSON.stringify(units))
  }, [hydrated, units])

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current)
      }
    }
  }, [])

  const queuedIncidents = useMemo(() => {
    const queue = new DispatchQueue(incidents.filter((incident) => incident.status === 'queued'))
    return queue.toSortedArray()
  }, [incidents])

  const dispatchedIncidents = useMemo(
    () => incidents.filter((incident) => incident.status === 'dispatched'),
    [incidents]
  )

  const resolvedIncidents = incidents.filter((incident) => incident.status === 'resolved')
  const selectedIncident =
    incidents.find((incident) => incident.id === selectedIncidentId) ??
    dispatchedIncidents[0] ??
    queuedIncidents[0]
  const selectedRoute =
    selectedIncident?.route ??
    (selectedIncident ? calculateRoute(selectedIncident.location) : undefined)
  const nextRecommendation = queuedIncidents[0]
    ? findBestResponder(queuedIncidents[0].location, units)
    : null
  const totalReduced = incidents.reduce(
    (total, incident) => total + (incident.route?.reducedMinutes ?? 0),
    0
  )
  const availableUnits = units.filter((unit) => unit.status === 'available').length
  const criticalOpen = incidents.filter(
    (incident) => incident.severity === 'Critical' && incident.status !== 'resolved'
  ).length

  function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAuthError('')

    if (mode === 'register') {
      if (users.some((user) => user.email.toLowerCase() === authForm.email.toLowerCase())) {
        setAuthError('An account with this email already exists.')
        return
      }

      const newUser: UserProfile = {
        id: crypto.randomUUID(),
        name: authForm.name.trim() || 'Sentinel User',
        email: authForm.email.trim().toLowerCase(),
        password: authForm.password,
        role: authForm.role
      }
      setUsers((current) => [...current, newUser])
      setCurrentUser(newUser)
      window.localStorage.setItem(sessionKey, newUser.id)
      return
    }

    const match = users.find(
      (user) =>
        user.email.toLowerCase() === authForm.email.trim().toLowerCase() &&
        user.password === authForm.password
    )

    if (!match) {
      setAuthError('Invalid email or password.')
      return
    }

    setCurrentUser(match)
    window.localStorage.setItem(sessionKey, match.id)
  }

  function logout() {
    window.localStorage.removeItem(sessionKey)
    setCurrentUser(null)
    setAuthForm((form) => ({ ...form, password: '' }))
  }

  function createIncident(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const incident: Incident = {
      id: `INC-${Date.now().toString().slice(-6)}`,
      location: requestForm.location,
      type: requestForm.type,
      severity: requestForm.severity,
      notes: requestForm.notes.trim(),
      reportedAt: Date.now(),
      status: 'queued'
    }

    setIncidents((current) => [incident, ...current])
    setSelectedIncidentId(incident.id)
    setRequestForm((form) => ({ ...form, notes: '' }))
  }

  function dispatchNext() {
    const queue = new DispatchQueue(incidents.filter((incident) => incident.status === 'queued'))
    const next = queue.extractMin()
    if (!next) return

    const assignment = findBestResponder(next.location, units)
    const route = assignment?.route ?? calculateRoute(next.location)

    setIncidents((current) =>
      current.map((incident) =>
        incident.id === next.id
          ? {
              ...incident,
              status: 'dispatched',
              assignedUnitId: assignment?.unit.id,
              assignedUnitName: assignment?.unit.callSign,
              route
            }
          : incident
      )
    )

    if (assignment) {
      setUnits((current) =>
        current.map((unit) =>
          unit.id === assignment.unit.id ? { ...unit, status: 'assigned' } : unit
        )
      )
    }
    setSelectedIncidentId(next.id)
  }

  function resolveIncident(id: string) {
    const incident = incidents.find((item) => item.id === id)
    setIncidents((current) =>
      current.map((item) => (item.id === id ? { ...item, status: 'resolved' } : item))
    )

    if (incident?.assignedUnitId) {
      setUnits((current) =>
        current.map((unit) =>
          unit.id === incident.assignedUnitId ? { ...unit, status: 'available' } : unit
        )
      )
    }
  }

  function resetDemo() {
    setIncidents(seedIncidents)
    setUnits(seedUnits)
    setSelectedIncidentId('')
  }

  function useDemoGpsLocation() {
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current)
      watchIdRef.current = null
    }

    setGpsPosition({
      lat: 13.0604,
      lng: 80.2496,
      accuracy: 25,
      updatedAt: Date.now()
    })
    setGpsStatus('Demo responder GPS active')
    setIsTracking(false)
  }

  function updateGpsPosition(position: GeolocationPosition) {
    setGpsPosition({
      lat: position.coords.latitude,
      lng: position.coords.longitude,
      accuracy: Math.round(position.coords.accuracy),
      updatedAt: Date.now()
    })
    setGpsStatus('GPS location active')
  }

  function handleGpsError(error: GeolocationPositionError) {
    const message =
      error.code === error.PERMISSION_DENIED
        ? 'Location permission denied'
        : error.code === error.POSITION_UNAVAILABLE
          ? 'Location unavailable'
          : 'Location request timed out'
    setGpsStatus(message)
    setIsTracking(false)
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current)
      watchIdRef.current = null
    }
  }

  function requestCurrentLocation() {
    if (!navigator.geolocation) {
      setGpsStatus('GPS is not supported in this browser')
      return
    }

    setGpsStatus('Waiting for location permission...')
    navigator.geolocation.getCurrentPosition(updateGpsPosition, handleGpsError, {
      enableHighAccuracy: true,
      timeout: 12000,
      maximumAge: 5000
    })
  }

  function toggleLiveTracking() {
    if (!navigator.geolocation) {
      setGpsStatus('GPS is not supported in this browser')
      return
    }

    if (isTracking && watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current)
      watchIdRef.current = null
      setIsTracking(false)
      setGpsStatus(gpsPosition ? 'GPS fixed location active' : 'GPS not connected')
      return
    }

    setGpsStatus('Starting live GPS tracking...')
    const watchId = navigator.geolocation.watchPosition(updateGpsPosition, handleGpsError, {
      enableHighAccuracy: true,
      timeout: 12000,
      maximumAge: 3000
    })
    watchIdRef.current = watchId
    setIsTracking(true)
  }

  if (!hydrated) {
    return <main className="page loading">Loading Sentinel Dispatch...</main>
  }

  if (!currentUser) {
    return (
      <main className="auth-shell">
        <section className="auth-intro">
          <div className="brand-mark">
            <ShieldCheck size={34} />
            <span>Sentinel Dispatch</span>
          </div>
          <p className="eyebrow">Emergency Routing Project</p>
          <h1>Field-ready dispatch for faster emergency response.</h1>
          <p>
            Login to manage priority cases, assign response units, and visualize Dijkstra-powered
            routing on a Google Maps-ready command dashboard.
          </p>
          <div className="auth-highlights">
            <span><Zap size={16} /> Min-Heap queue</span>
            <span><Route size={16} /> Dijkstra routing</span>
            <span><Ambulance size={16} /> Fleet assignment</span>
          </div>
        </section>

        <section className="auth-panel" aria-label="Authentication form">
          <div className="panel-title">
            <div>
              <p className="eyebrow">Secure Entry</p>
              <h2>{mode === 'login' ? 'Welcome back' : 'Create operator'}</h2>
            </div>
            <UserRound size={24} />
          </div>

          <div className="switcher">
            <button className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>
              Login
            </button>
            <button
              className={mode === 'register' ? 'active' : ''}
              onClick={() => setMode('register')}
            >
              Create
            </button>
          </div>

          <form onSubmit={handleAuth} className="form-grid">
            {mode === 'register' && (
              <label>
                Name
                <input
                  value={authForm.name}
                  onChange={(event) => setAuthForm({ ...authForm, name: event.target.value })}
                  placeholder="Responder name"
                />
              </label>
            )}
            <label>
              Email
              <input
                type="email"
                value={authForm.email}
                onChange={(event) => setAuthForm({ ...authForm, email: event.target.value })}
                required
              />
            </label>
            <label>
              Password
              <input
                type="password"
                value={authForm.password}
                onChange={(event) => setAuthForm({ ...authForm, password: event.target.value })}
                required
                minLength={6}
              />
            </label>
            {mode === 'register' && (
              <label>
                Role
                <select
                  value={authForm.role}
                  onChange={(event) =>
                    setAuthForm({ ...authForm, role: event.target.value as Role })
                  }
                >
                  <option value="dispatcher">Dispatcher</option>
                  <option value="responder">Responder</option>
                </select>
              </label>
            )}
            {authError && <p className="error">{authError}</p>}
            <button className="primary" type="submit">
              <ShieldCheck size={18} />
              {mode === 'login' ? 'Login' : 'Create Account'}
            </button>
          </form>

          <div className="demo-accounts">
            <strong>Demo accounts</strong>
            <span>dispatcher@sentinel.local / dispatcher123</span>
            <span>responder@sentinel.local / responder123</span>
          </div>
        </section>
      </main>
    )
  }

  return (
    <main className="page">
      <header className="command-hero">
        <div>
          <div className="brand-mark">
            <ShieldCheck size={30} />
            <span>Sentinel Dispatch</span>
          </div>
          <p className="eyebrow">Emergency operations dashboard</p>
          <h1>Live routing, triage, and fleet control.</h1>
          <div className="status-row">
            <span><Activity size={16} /> System online</span>
            <span><MapPin size={16} /> Chennai demo grid</span>
            <span><Navigation size={16} /> {googleMapsKey ? 'Google Maps enabled' : 'Demo map mode'}</span>
            <span><Radio size={16} /> {isTracking ? 'Live GPS tracking' : gpsStatus}</span>
          </div>
        </div>
        <div className="operator-panel">
          <div>
            <span>Signed in as</span>
            <strong>{currentUser.name}</strong>
            <small>{currentUser.role}</small>
          </div>
          <button onClick={logout}>
            <LogOut size={17} />
            Logout
          </button>
        </div>
      </header>

      <section className="metrics-band" aria-label="Impact metrics">
        <Metric icon={<Siren />} label="Queued Cases" value={queuedIncidents.length.toString()} tone="red" />
        <Metric icon={<Radio />} label="Available Units" value={`${availableUnits}/${units.length}`} tone="green" />
        <Metric icon={<Clock3 />} label="Time Reduced" value={`${totalReduced} min`} tone="amber" />
        <Metric icon={<AlertTriangle />} label="Critical Open" value={criticalOpen.toString()} tone="blue" />
      </section>

      <section className="ops-layout">
        <aside className="control-column">
          {currentUser.role === 'dispatcher' && (
            <Panel eyebrow="Module 1" title="Create Incident" icon={<Siren />}>
              <form onSubmit={createIncident} className="form-grid">
                <label>
                  Location
                  <select
                    value={requestForm.location}
                    onChange={(event) =>
                      setRequestForm({ ...requestForm, location: event.target.value })
                    }
                  >
                    {roadNodes
                      .filter((node) => node.id !== 'Central EMS')
                      .map((node) => (
                        <option key={node.id} value={node.id}>
                          {node.label}
                        </option>
                      ))}
                  </select>
                </label>
                <label>
                  Emergency Type
                  <select
                    value={requestForm.type}
                    onChange={(event) =>
                      setRequestForm({ ...requestForm, type: event.target.value })
                    }
                  >
                    {incidentTypes.map((type) => (
                      <option key={type}>{type}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Severity
                  <select
                    value={requestForm.severity}
                    onChange={(event) =>
                      setRequestForm({
                        ...requestForm,
                        severity: event.target.value as Severity
                      })
                    }
                  >
                    {severities.map((severity) => (
                      <option key={severity}>{severity}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Field Notes
                  <textarea
                    value={requestForm.notes}
                    onChange={(event) =>
                      setRequestForm({ ...requestForm, notes: event.target.value })
                    }
                    placeholder="Patient condition, landmark, access constraints"
                  />
                </label>
                <button className="primary" type="submit">
                  <Siren size={18} />
                  Add to Queue
                </button>
              </form>
            </Panel>
          )}

          <Panel eyebrow="Fleet" title="Responder Units" icon={<Ambulance />}>
            <div className="unit-list">
              {units.map((unit) => (
                <div className="unit-row" key={unit.id}>
                  <div className={`unit-status ${unit.status}`} />
                  <div>
                    <strong>{unit.callSign}</strong>
                    <span>{unit.team}</span>
                    <small>{unit.baseLocation} | {unit.capabilities.join(', ')}</small>
                  </div>
                  <em>{unit.status}</em>
                </div>
              ))}
            </div>
          </Panel>
        </aside>

        <section className="map-panel">
          <div className="map-header">
            <div>
              <p className="eyebrow">Module 3</p>
              <h2>Optimal Route Intelligence</h2>
            </div>
            {selectedRoute && <RiskBadge route={selectedRoute} severity={selectedIncident?.severity} />}
          </div>
          <RouteCanvas
            route={selectedRoute}
            gpsPosition={gpsPosition}
            gpsStatus={gpsStatus}
            isTracking={isTracking}
            onLocate={requestCurrentLocation}
            onToggleTracking={toggleLiveTracking}
            onUseDemoGps={useDemoGpsLocation}
          />
          <div className="route-dossier">
            {selectedRoute ? (
              <>
                <div>
                  <span>Dispatch route</span>
                  <strong>
                    {gpsPosition ? 'Your GPS location' : selectedRoute.source} to{' '}
                    {selectedRoute.target}
                  </strong>
                </div>
                <div>
                  <span>{gpsPosition ? 'Live Maps ETA' : 'Optimized ETA'}</span>
                  <strong>{selectedRoute.etaLabel ?? `${selectedRoute.totalMinutes} min`}</strong>
                </div>
                <div>
                  <span>GPS accuracy</span>
                  <strong>{gpsPosition ? `${gpsPosition.accuracy} m` : 'Not active'}</strong>
                </div>
              </>
            ) : (
              <p>Select or dispatch a case to calculate the route.</p>
            )}
          </div>
          <RouteTimeline route={selectedRoute} />
        </section>

        <aside className="queue-column">
          <Panel
            eyebrow="Module 2"
            title="Priority Queue"
            icon={<Zap />}
            action={
              currentUser.role === 'dispatcher' && (
                <button
                  className="primary compact"
                  onClick={dispatchNext}
                  disabled={!queuedIncidents.length}
                >
                  <Navigation size={17} />
                  Dispatch Next
                </button>
              )
            }
          >
            {nextRecommendation && queuedIncidents[0] && (
              <div className="recommendation">
                <span>Recommended unit</span>
                <strong>{nextRecommendation.unit.callSign}</strong>
                <small>
                  {queuedIncidents[0].location} in {nextRecommendation.route.totalMinutes} min
                </small>
              </div>
            )}
            <div className="list-stack">
              {queuedIncidents.length === 0 ? (
                <p className="empty">No queued emergencies.</p>
              ) : (
                queuedIncidents.map((incident, index) => (
                  <IncidentRow
                    key={incident.id}
                    incident={incident}
                    rank={index + 1}
                    selected={selectedIncident?.id === incident.id}
                    onSelect={() => setSelectedIncidentId(incident.id)}
                  />
                ))
              )}
            </div>
          </Panel>

          <Panel eyebrow="Responder View" title="Active Dispatches" icon={<Radio />}>
            <div className="list-stack">
              {dispatchedIncidents.length === 0 ? (
                <p className="empty">No active routes yet.</p>
              ) : (
                dispatchedIncidents.map((incident) => (
                  <ActiveDispatch
                    key={incident.id}
                    incident={incident}
                    selected={selectedIncident?.id === incident.id}
                    onSelect={() => setSelectedIncidentId(incident.id)}
                    onResolve={() => resolveIncident(incident.id)}
                    canResolve={currentUser.role === 'dispatcher'}
                  />
                ))
              )}
            </div>
          </Panel>
        </aside>
      </section>

      <section className="about-band">
        <div>
          <p className="eyebrow">About</p>
          <h2>Capstone Project Credits</h2>
        </div>
        <p>
          Created by Nithya D, Harini S, and Myuri sri under the guidance of
          Dr. M. Mahaveerkanan. The project demonstrates emergency request intake,
          priority scheduling through a Min-Heap, nearest-unit selection, and
          shortest-path routing using Dijkstra&apos;s formula: d_v = min(d_v, d_u + w_uv).
        </p>
        <div className="about-actions">
          <span>{resolvedIncidents.length} resolved cases</span>
          <button onClick={resetDemo}>
            <CheckCircle2 size={17} />
            Reset Demo
          </button>
        </div>
      </section>
    </main>
  )
}

function Panel({
  eyebrow,
  title,
  icon,
  action,
  children
}: {
  eyebrow: string
  title: string
  icon: ReactNode
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="panel">
      <div className="panel-title">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h2>{title}</h2>
        </div>
        <div className="panel-tools">
          {action}
          <span className="panel-icon">{icon}</span>
        </div>
      </div>
      {children}
    </section>
  )
}

function Metric({
  icon,
  label,
  value,
  tone
}: {
  icon: ReactNode
  label: string
  value: string
  tone: 'red' | 'green' | 'amber' | 'blue'
}) {
  return (
    <div className={`metric ${tone}`}>
      <span className="metric-icon">{icon}</span>
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
    </div>
  )
}

function IncidentRow({
  incident,
  rank,
  selected,
  onSelect
}: {
  incident: Incident
  rank: number
  selected: boolean
  onSelect: () => void
}) {
  return (
    <button className={`incident-row ${selected ? 'selected' : ''}`} onClick={onSelect}>
      <div className="rank">{rank}</div>
      <div>
        <span className={`severity ${incident.severity.toLowerCase()}`}>{incident.severity}</span>
        <h3>{incident.type}</h3>
        <p>{incident.location}</p>
        {incident.notes && <small>{incident.notes}</small>}
      </div>
      <time>{formatTime(incident.reportedAt)}</time>
    </button>
  )
}

function ActiveDispatch({
  incident,
  selected,
  onSelect,
  onResolve,
  canResolve
}: {
  incident: Incident
  selected: boolean
  onSelect: () => void
  onResolve: () => void
  canResolve: boolean
}) {
  return (
    <div className={`active-row ${selected ? 'selected' : ''}`}>
      <button onClick={onSelect}>
        <span className={`severity ${incident.severity.toLowerCase()}`}>{incident.severity}</span>
        <h3>{incident.type}</h3>
        <p>{incident.location}</p>
        <small>
          {incident.assignedUnitName ?? 'Unassigned'} |{' '}
          {incident.route?.etaLabel ?? `${incident.route?.totalMinutes ?? 0} min`}
        </small>
      </button>
      {canResolve && (
        <button className="resolve" onClick={onResolve}>
          Resolve
        </button>
      )}
    </div>
  )
}

function RouteCanvas({
  route,
  gpsPosition,
  gpsStatus,
  isTracking,
  onLocate,
  onToggleTracking,
  onUseDemoGps
}: {
  route?: RouteResult
  gpsPosition: GpsPosition | null
  gpsStatus: string
  isTracking: boolean
  onLocate: () => void
  onToggleTracking: () => void
  onUseDemoGps: () => void
}) {
  if (googleMapsKey) {
    return (
      <GoogleRouteMap
        route={route}
        gpsPosition={gpsPosition}
        gpsStatus={gpsStatus}
        isTracking={isTracking}
        onLocate={onLocate}
        onToggleTracking={onToggleTracking}
        onUseDemoGps={onUseDemoGps}
      />
    )
  }

  return (
    <FallbackRouteMap
      route={route}
      gpsPosition={gpsPosition}
      gpsStatus={gpsStatus}
      isTracking={isTracking}
      onLocate={onLocate}
      onToggleTracking={onToggleTracking}
      onUseDemoGps={onUseDemoGps}
    />
  )
}

function GoogleRouteMap({
  route,
  gpsPosition,
  gpsStatus,
  isTracking,
  onLocate,
  onToggleTracking,
  onUseDemoGps
}: {
  route?: RouteResult
  gpsPosition: GpsPosition | null
  gpsStatus: string
  isTracking: boolean
  onLocate: () => void
  onToggleTracking: () => void
  onUseDemoGps: () => void
}) {
  const mapRef = useRef<HTMLDivElement>(null)
  const [scriptReady, setScriptReady] = useState(false)
  const [status, setStatus] = useState('Loading Google Maps...')
  const [summary, setSummary] = useState('')

  useEffect(() => {
    if (!scriptReady || !window.google?.maps || !mapRef.current) return

    const centerNode = gpsPosition ?? getNode(route?.target ?? 'Central EMS')
    const map = new window.google.maps.Map(mapRef.current, {
      center: { lat: centerNode.lat, lng: centerNode.lng },
      zoom: 12,
      disableDefaultUI: true,
      zoomControl: true,
      styles: [
        { featureType: 'poi', stylers: [{ visibility: 'off' }] },
        { featureType: 'transit', stylers: [{ visibility: 'off' }] },
        { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#d8e3ef' }] },
        { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#c8e7ec' }] }
      ]
    })

    roadNodes.forEach((node) => {
      new window.google.maps.Marker({
        position: { lat: node.lat, lng: node.lng },
        map,
        title: node.label
      })
    })

    if (gpsPosition) {
      new window.google.maps.Marker({
        position: { lat: gpsPosition.lat, lng: gpsPosition.lng },
        map,
        title: 'Your live GPS location',
        icon: {
          path: window.google.maps.SymbolPath.CIRCLE,
          scale: 9,
          fillColor: '#1f6feb',
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeWeight: 3
        }
      })
    }

    if (!route) {
      setStatus('Google Maps ready')
      setSummary(
        gpsPosition
          ? `GPS active at ${gpsPosition.accuracy} m accuracy`
          : 'Allow GPS and dispatch a case to draw live driving directions.'
      )
      return
    }

    const graphOrigin = getNode(route.source)
    const destination = getNode(route.target)
    const origin = gpsPosition
      ? { lat: gpsPosition.lat, lng: gpsPosition.lng }
      : { lat: graphOrigin.lat, lng: graphOrigin.lng }
    const renderer = new window.google.maps.DirectionsRenderer({
      map,
      suppressMarkers: false,
      polylineOptions: {
        strokeColor: '#f97316',
        strokeOpacity: 0.95,
        strokeWeight: 6
      }
    })
    const service = new window.google.maps.DirectionsService()

    service.route(
      {
        origin,
        destination: { lat: destination.lat, lng: destination.lng },
        waypoints: gpsPosition ? [] : route.path.slice(1, -1).map((nodeId) => {
          const node = getNode(nodeId)
          return { location: { lat: node.lat, lng: node.lng }, stopover: false }
        }),
        travelMode: window.google.maps.TravelMode.DRIVING,
        provideRouteAlternatives: false,
        drivingOptions: {
          departureTime: new Date(),
          trafficModel: 'bestguess'
        }
      },
      (result: any, directionStatus: string) => {
        if (directionStatus === 'OK' && result) {
          renderer.setDirections(result)
          const leg = result.routes?.[0]?.legs?.[0]
          setStatus(gpsPosition ? 'Live GPS emergency route active' : 'Google live route active')
          setSummary(
            `${leg?.distance?.text ?? 'Road route'} | ${
              leg?.duration_in_traffic?.text ?? leg?.duration?.text ?? route.etaLabel
            }`
          )
        } else {
          setStatus(`Google route unavailable: ${directionStatus}`)
          setSummary('Fallback graph route remains available below.')
        }
      }
    )

    return () => renderer.setMap(null)
  }, [route, scriptReady, gpsPosition])

  return (
    <div className="google-map-shell">
      <Script
        id="google-maps-js"
        src={`https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(googleMapsKey)}&libraries=places`}
        strategy="afterInteractive"
        onLoad={() => setScriptReady(true)}
        onError={() => setStatus('Google Maps key or network failed. Use demo graph mode.')}
      />
      <LiveMapToolbar
        gpsPosition={gpsPosition}
        gpsStatus={gpsStatus}
        isTracking={isTracking}
        onLocate={onLocate}
        onToggleTracking={onToggleTracking}
        onUseDemoGps={onUseDemoGps}
      />
      <div ref={mapRef} className="google-map" />
      <div className="map-status">
        <span>{status}</span>
        <strong>{summary}</strong>
      </div>
    </div>
  )
}

function FallbackRouteMap({
  route,
  gpsPosition,
  gpsStatus,
  isTracking,
  onLocate,
  onToggleTracking,
  onUseDemoGps
}: {
  route?: RouteResult
  gpsPosition: GpsPosition | null
  gpsStatus: string
  isTracking: boolean
  onLocate: () => void
  onToggleTracking: () => void
  onUseDemoGps: () => void
}) {
  const activePairs = new Set(
    route?.path.slice(0, -1).map((node, index) => makePair(node, route.path[index + 1])) ?? []
  )

  return (
    <div className="fallback-map-shell">
      <LiveMapToolbar
        gpsPosition={gpsPosition}
        gpsStatus={gpsStatus}
        isTracking={isTracking}
        onLocate={onLocate}
        onToggleTracking={onToggleTracking}
        onUseDemoGps={onUseDemoGps}
      />
      <svg className="route-map" viewBox="0 0 100 100" role="img" aria-label="Road network route map">
        <rect x="0" y="0" width="100" height="100" rx="4" />
        {roadEdges.map((edge) => {
          const from = roadNodes.find((node) => node.id === edge.from)
          const to = roadNodes.find((node) => node.id === edge.to)
          if (!from || !to) return null
          const active = activePairs.has(makePair(edge.from, edge.to))
          return (
            <line
              key={`${edge.from}-${edge.to}`}
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              className={active ? 'road active-road' : 'road'}
            />
          )
        })}
        {roadNodes.map((node) => {
          const active = route?.path.includes(node.id)
          return (
            <g key={node.id}>
              <circle
                cx={node.x}
                cy={node.y}
                r={active ? 3.2 : 2.4}
                className={active ? 'node active-node' : 'node'}
              />
              <text
                x={node.x > 80 ? node.x - 2.8 : node.x + 2.8}
                y={node.y - 2.8}
                textAnchor={node.x > 80 ? 'end' : 'start'}
              >
                {node.label}
              </text>
            </g>
          )
        })}
      </svg>
      <div className="map-status static">
        <span>{googleMapsKey ? 'Google Maps loading' : 'Demo map mode'}</span>
        <strong>
          {gpsPosition
            ? `GPS captured at ${gpsPosition.accuracy} m accuracy. Add the Google API key for real road routing.`
            : 'Add the Google Maps API key to switch this panel to live road maps.'}
        </strong>
      </div>
    </div>
  )
}

function LiveMapToolbar({
  gpsPosition,
  gpsStatus,
  isTracking,
  onLocate,
  onToggleTracking,
  onUseDemoGps
}: {
  gpsPosition: GpsPosition | null
  gpsStatus: string
  isTracking: boolean
  onLocate: () => void
  onToggleTracking: () => void
  onUseDemoGps: () => void
}) {
  const permissionDenied = gpsStatus.toLowerCase().includes('permission denied')

  return (
    <div className="live-map-toolbar">
      <div>
        <span>{isTracking ? 'Live responder GPS' : 'Responder GPS'}</span>
        <strong>
          {gpsPosition
            ? `${gpsPosition.lat.toFixed(5)}, ${gpsPosition.lng.toFixed(5)}`
            : gpsStatus}
        </strong>
        {gpsPosition && <small>Accuracy {gpsPosition.accuracy} m | {formatTime(gpsPosition.updatedAt)}</small>}
        {permissionDenied && (
          <small className="gps-help">
            Allow Location in browser site settings, reload, then try again. Demo GPS keeps routing available.
          </small>
        )}
      </div>
      <div className="gps-actions">
        <button onClick={onLocate}>
          <MapPin size={17} />
          Use My GPS
        </button>
        <button className={isTracking ? 'tracking' : ''} onClick={onToggleTracking}>
          <Radio size={17} />
          {isTracking ? 'Stop Live GPS' : 'Start Live GPS'}
        </button>
        <button onClick={onUseDemoGps}>
          <Navigation size={17} />
          Demo GPS
        </button>
      </div>
    </div>
  )
}

function RouteTimeline({ route }: { route?: RouteResult }) {
  if (!route) return null

  return (
    <div className="timeline">
      {route.path.map((node, index) => (
        <div className="timeline-step" key={`${node}-${index}`}>
          <span>{index + 1}</span>
          <div>
            <strong>{node}</strong>
            <small>{index === 0 ? 'Unit origin' : index === route.path.length - 1 ? 'Incident site' : 'Waypoint'}</small>
          </div>
        </div>
      ))}
    </div>
  )
}

function RiskBadge({ route, severity }: { route: RouteResult; severity?: Severity }) {
  const highRisk = severity === 'Critical' || route.totalMinutes > 15
  const className = highRisk ? 'risk high' : route.totalMinutes > 10 ? 'risk medium' : 'risk low'
  return <span className={className}>{highRisk ? 'High SLA risk' : route.totalMinutes > 10 ? 'Watch ETA' : 'On target'}</span>
}

function getNode(id: string) {
  return roadNodes.find((node) => node.id === id) ?? roadNodes[0]
}

function makePair(a: string, b: string) {
  return [a, b].sort().join('|')
}

function readStorage<T>(key: string, fallback: T) {
  try {
    const value = window.localStorage.getItem(key)
    return value ? (JSON.parse(value) as T) : fallback
  } catch {
    return fallback
  }
}

function formatTime(timestamp: number) {
  return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}
