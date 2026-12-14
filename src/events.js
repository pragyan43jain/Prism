// Mock events follow the team contract. Replace this source with EventSource when
// the backend endpoint is ready; graph state consumes the same event objects.
export const sampleEvents = [
  { schemaVersion: 1, traceId: 'req-42', nodeId: 'source', parentIds: [], signal: 'onNext', thread: 'reactor-http-epoll-2', timestampNanos: 1733851200000000000, sequence: 1, requested: 8, outstanding: 8, error: null, droppedEvents: 0 },
  { schemaVersion: 1, traceId: 'req-42', nodeId: 'filter', parentIds: ['source'], signal: 'onNext', thread: 'reactor-http-epoll-2', timestampNanos: 1733851200000100000, sequence: 2, requested: 8, outstanding: 7, error: null, droppedEvents: 0 },
  { schemaVersion: 1, traceId: 'req-42', nodeId: 'flatmap', parentIds: ['filter'], signal: 'onNext', thread: 'parallel-2', timestampNanos: 1733851200000200000, sequence: 3, requested: 4, outstanding: 3, error: null, droppedEvents: 0 },
  { schemaVersion: 1, traceId: 'req-42', nodeId: 'publish', parentIds: ['flatmap'], signal: 'request', thread: 'parallel-2', timestampNanos: 1733851200000300000, sequence: 4, requested: 2, outstanding: 1, error: null, droppedEvents: 0 },
  { schemaVersion: 1, traceId: 'req-42', nodeId: 'publish', parentIds: ['flatmap'], signal: 'onNext', thread: 'parallel-2', timestampNanos: 1733851200000400000, sequence: 5, requested: 2, outstanding: 0, error: null, droppedEvents: 0 },
  { schemaVersion: 1, traceId: 'req-42', nodeId: 'sink', parentIds: ['publish'], signal: 'onNext', thread: 'boundedElastic-1', timestampNanos: 1733851200000500000, sequence: 6, requested: 1, outstanding: 0, error: null, droppedEvents: 0 },
  { schemaVersion: 1, traceId: 'req-42', nodeId: 'publish', parentIds: ['flatmap'], signal: 'request', thread: 'parallel-2', timestampNanos: 1733851200000600000, sequence: 7, requested: 1, outstanding: 0, error: null, droppedEvents: 0 },
  { schemaVersion: 1, traceId: 'req-42', nodeId: 'publish', parentIds: ['flatmap'], signal: 'onNext', thread: 'parallel-2', timestampNanos: 1733851200000700000, sequence: 8, requested: 1, outstanding: 0, error: null, droppedEvents: 0 },
  { schemaVersion: 1, traceId: 'req-42', nodeId: 'publish', parentIds: ['flatmap'], signal: 'onError', thread: 'parallel-2', timestampNanos: 1733851200000800000, sequence: 9, requested: 1, outstanding: 0, error: 'TimeoutException: downstream did not respond', droppedEvents: 0 },
  { schemaVersion: 1, traceId: 'req-42', nodeId: 'publish', parentIds: ['flatmap'], signal: 'onNext', thread: 'parallel-2', timestampNanos: 1733851200000900000, sequence: 10, requested: 4, outstanding: 3, error: null, droppedEvents: 0 },
  { schemaVersion: 1, traceId: 'req-42', nodeId: 'sink', parentIds: ['publish'], signal: 'onComplete', thread: 'boundedElastic-1', timestampNanos: 1733851200001000000, sequence: 11, requested: 4, outstanding: 3, error: null, droppedEvents: 0 },
];

export const initialNodes = [
  { id: 'source', type: 'operator', position: { x: 40, y: 150 }, data: { title: 'HTTP source', kind: 'SOURCE', description: 'Incoming request stream' } },
  { id: 'filter', type: 'operator', position: { x: 290, y: 150 }, data: { title: 'filter', kind: 'FILTER', description: 'Validate request' } },
  { id: 'flatmap', type: 'operator', position: { x: 540, y: 150 }, data: { title: 'flatMap', kind: 'ASYNC', description: 'Enrich in parallel' } },
  { id: 'publish', type: 'operator', position: { x: 810, y: 150 }, data: { title: 'publishOn', kind: 'SCHEDULER', description: 'Switch execution thread' } },
  { id: 'sink', type: 'operator', position: { x: 1080, y: 150 }, data: { title: 'response', kind: 'SINK', description: 'Write downstream response' } },
];

export const initialEdges = [
  { id: 'e-source-filter', source: 'source', target: 'filter', animated: true },
  { id: 'e-filter-flatmap', source: 'filter', target: 'flatmap', animated: true },
  { id: 'e-flatmap-publish', source: 'flatmap', target: 'publish', animated: true },
  { id: 'e-publish-sink', source: 'publish', target: 'sink', animated: true },
];
