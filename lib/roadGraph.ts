import type { ResponderUnit, RoadEdge, RouteResult } from '@/types'
import { roadEdges } from './demoData'

type Neighbor = {
  node: string
  minutes: number
}

export class RoadGraph {
  private adjacency = new Map<string, Neighbor[]>()

  constructor(edges: RoadEdge[]) {
    edges.forEach((edge) => this.addEdge(edge.from, edge.to, edge.minutes))
  }

  addEdge(from: string, to: string, minutes: number) {
    this.addDirectedEdge(from, to, minutes)
    this.addDirectedEdge(to, from, minutes)
  }

  shortestPath(source: string, target: string) {
    const distances = new Map<string, number>()
    const previous = new Map<string, string | null>()
    const unvisited = new Set<string>()

    this.adjacency.forEach((_, node) => {
      distances.set(node, Number.POSITIVE_INFINITY)
      previous.set(node, null)
      unvisited.add(node)
    })

    distances.set(source, 0)

    while (unvisited.size > 0) {
      const current = this.getClosestUnvisited(unvisited, distances)
      if (!current || current === target) break

      unvisited.delete(current)

      for (const edge of this.adjacency.get(current) ?? []) {
        if (!unvisited.has(edge.node)) continue

        // Dijkstra relaxation: d_v = min(d_v, d_u + w_uv)
        const candidate = (distances.get(current) ?? Infinity) + edge.minutes
        if (candidate < (distances.get(edge.node) ?? Infinity)) {
          distances.set(edge.node, candidate)
          previous.set(edge.node, current)
        }
      }
    }

    const totalMinutes = distances.get(target) ?? Infinity
    return {
      path: Number.isFinite(totalMinutes) ? this.reconstructPath(previous, target) : [],
      totalMinutes
    }
  }

  private addDirectedEdge(from: string, to: string, minutes: number) {
    const neighbors = this.adjacency.get(from) ?? []
    neighbors.push({ node: to, minutes })
    this.adjacency.set(from, neighbors)
    if (!this.adjacency.has(to)) this.adjacency.set(to, [])
  }

  private getClosestUnvisited(unvisited: Set<string>, distances: Map<string, number>) {
    let closest: string | null = null
    let bestDistance = Number.POSITIVE_INFINITY

    unvisited.forEach((node) => {
      const distance = distances.get(node) ?? Number.POSITIVE_INFINITY
      if (distance < bestDistance) {
        bestDistance = distance
        closest = node
      }
    })

    return closest
  }

  private reconstructPath(previous: Map<string, string | null>, target: string) {
    const path = [target]
    let current = previous.get(target)
    while (current) {
      path.unshift(current)
      current = previous.get(current)
    }
    return path
  }
}

export function calculateRoute(target: string, source = 'Central EMS'): RouteResult {
  const graph = new RoadGraph(roadEdges)
  const shortest = graph.shortestPath(source, target)
  const totalMinutes = Number.isFinite(shortest.totalMinutes) ? shortest.totalMinutes : 0
  const traditionalMinutes = Math.ceil(totalMinutes * 1.35 + 4)

  return {
    source,
    target,
    path: shortest.path,
    totalMinutes,
    traditionalMinutes,
    reducedMinutes: Math.max(0, traditionalMinutes - totalMinutes),
    etaLabel: `${totalMinutes} min`
  }
}

export function findBestResponder(target: string, units: ResponderUnit[]) {
  const availableUnits = units.filter((unit) => unit.status === 'available')
  if (availableUnits.length === 0) return null

  return availableUnits
    .map((unit) => ({ unit, route: calculateRoute(target, unit.baseLocation) }))
    .sort((a, b) => a.route.totalMinutes - b.route.totalMinutes)[0]
}
