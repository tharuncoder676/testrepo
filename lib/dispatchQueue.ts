import type { Incident, Severity } from '@/types'

const severityRank: Record<Severity, number> = {
  Critical: 1,
  Moderate: 2,
  Low: 3
}

export class DispatchQueue {
  private heap: Incident[] = []

  constructor(items: Incident[] = []) {
    items.forEach((item) => this.insert(item))
  }

  insert(incident: Incident) {
    this.heap.push(incident)
    this.bubbleUp(this.heap.length - 1)
  }

  extractMin() {
    if (this.heap.length === 0) return null
    if (this.heap.length === 1) return this.heap.pop() ?? null

    const min = this.heap[0]
    const last = this.heap.pop()
    if (last) {
      this.heap[0] = last
      this.heapify(0)
    }
    return min
  }

  peek() {
    return this.heap[0] ?? null
  }

  size() {
    return this.heap.length
  }

  toSortedArray() {
    const clone = new DispatchQueue(this.heap)
    const result: Incident[] = []
    while (clone.size() > 0) {
      const next = clone.extractMin()
      if (next) result.push(next)
    }
    return result
  }

  private bubbleUp(index: number) {
    let current = index
    while (current > 0) {
      const parent = Math.floor((current - 1) / 2)
      if (this.compare(this.heap[current], this.heap[parent]) >= 0) break
      this.swap(current, parent)
      current = parent
    }
  }

  private heapify(index: number) {
    let smallest = index
    const left = index * 2 + 1
    const right = index * 2 + 2

    if (left < this.heap.length && this.compare(this.heap[left], this.heap[smallest]) < 0) {
      smallest = left
    }

    if (right < this.heap.length && this.compare(this.heap[right], this.heap[smallest]) < 0) {
      smallest = right
    }

    if (smallest !== index) {
      this.swap(index, smallest)
      this.heapify(smallest)
    }
  }

  private compare(a: Incident, b: Incident) {
    const priorityDelta = severityRank[a.severity] - severityRank[b.severity]
    if (priorityDelta !== 0) return priorityDelta
    return a.reportedAt - b.reportedAt
  }

  private swap(a: number, b: number) {
    const temp = this.heap[a]
    this.heap[a] = this.heap[b]
    this.heap[b] = temp
  }
}

export const getSeverityRank = (severity: Severity) => severityRank[severity]
