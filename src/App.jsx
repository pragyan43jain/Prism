import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ReactFlow, Background, Controls, Handle, Position } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Activity, AlertTriangle, Check, Clock3, Play, Radio, RotateCcw, Wifi } from 'lucide-react';
import { initialEdges, initialNodes, sampleEvents } from './events.js';

const kindColors = { SOURCE: '#267355', FILTER: '#425e9b', ASYNC: '#70519d', SCHEDULER: '#986715', SINK: '#267355' };

function OperatorNode({ data }) {
  const color = data.status === 'error' || data.status === 'backpressure' ? '#af4036' : kindColors[data.kind] || '#267355';
  return (
    <div className={`operator-node ${data.status || ''} ${data.active ? 'is-active' : ''}`} style={{ '--node-accent': color }}>
      <Handle type="target" position={Position.Left} />
      <div className="node-topline"><span className="node-kind">{data.kind}</span><span className="node-live-dot" /></div>
      <div className="node-title">{data.title}</div>
      <div className="node-description">{data.description}</div>
      <div className="node-footer">
        <span>{data.count || '0'} signals</span>
        {data.status && <span className="node-status">{data.status === 'error' ? 'ERROR' : 'SLOW'}</span>}
      </div>
      {data.status && <div className="node-alert">{data.status === 'error' ? data.errorLabel || 'Stream error' : 'Backpressure detected'}</div>}
      <Handle type="source" position={Position.Right} />
    </div>
  );
}

const nodeTypes = { operator: OperatorNode };

function App() {
  const [nodes, setNodes] = useState(initialNodes);
  const [edges] = useState(initialEdges);
  const [events, setEvents] = useState([]);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(850);
  const [sourceMode, setSourceMode] = useState('sample');
  const [selectedNode, setSelectedNode] = useState(null);
  const [streamState, setStreamState] = useState('sample');
  const timerRef = useRef(null);
  const cursorRef = useRef(0);
  const streamEventsRef = useRef(sampleEvents);

  const applyEvent = useCallback((event) => {
    setEvents((current) => [event, ...current].slice(0, 40));
    setNodes((current) => current.map((node) => {
      if (node.id !== event.nodeId) return { ...node, data: { ...node.data, active: false } };
      const isError = event.signal === 'onError';
      const isSlow = event.signal === 'request' && event.outstanding <= 1;
      const isRecovery = event.signal === 'onComplete' || (event.signal === 'onNext' && event.outstanding > 1);
      const nextStatus = isError ? 'error' : isSlow ? 'backpressure' : isRecovery ? '' : node.data.status;
      return {
        ...node,
        data: {
          ...node.data,
          active: true,
          count: (Number(node.data.count) || 0) + 1,
          status: nextStatus,
          errorLabel: isError ? (event.error || 'Stream error') : (isRecovery ? '' : node.data.errorLabel),
          lastSignal: event.signal,
          thread: event.thread,
        },
      };
    }));
  }, []);

  const reset = useCallback(() => {
    setPlaying(false);
    clearTimeout(timerRef.current);
    cursorRef.current = 0;
    streamEventsRef.current = sampleEvents;
    setNodes(initialNodes);
    setEvents([]);
    setSelectedNode(null);
  }, []);

  const emitNext = useCallback(() => {
    const event = streamEventsRef.current[cursorRef.current];
    if (!event) {
      setPlaying(false);
      return;
    }
    cursorRef.current += 1;
    applyEvent(event);
  }, [applyEvent]);

  useEffect(() => {
    if (!playing) return undefined;
    timerRef.current = setInterval(() => {
      if (cursorRef.current >= streamEventsRef.current.length) {
        setPlaying(false);
        return;
      }
      emitNext();
    }, speed);
    return () => clearInterval(timerRef.current);
  }, [playing, speed, emitNext]);

  const runScenario = (scenario) => {
    reset();
    setSourceMode('sample');
    const eventsToRun = scenario === 'error'
      ? sampleEvents.filter((event) => [1, 2, 3, 4, 5, 6, 7, 8].includes(event.sequence))
        .concat(sampleEvents.filter((event) => event.signal === 'onError'))
      : scenario === 'recovery'
        ? [sampleEvents[0], sampleEvents[1], sampleEvents[2], sampleEvents[3], sampleEvents[4], sampleEvents[6], sampleEvents[7], sampleEvents[9], sampleEvents[10]]
        : sampleEvents;
    streamEventsRef.current = eventsToRun;
    setPlaying(true);
  };

  const latest = events[0];
  const activeNodes = nodes.filter((node) => node.data.status);
  const traceCount = useMemo(() => new Set(events.map((event) => event.traceId)).size, [events]);
  const operatorCounts = nodes.map((node) => ({ label: node.data.title, count: events.filter((event) => event.nodeId === node.id).length }));
  const signalCounts = ['onNext', 'request', 'onError', 'onComplete'].map((signal) => ({ label: signal, count: events.filter((event) => event.signal === signal).length }));
  const maxOperatorCount = Math.max(1, ...operatorCounts.map((item) => item.count));
  const maxSignalCount = Math.max(1, ...signalCounts.map((item) => item.count));

  useEffect(() => {
    const endpoint = import.meta.env.VITE_SSE_URL;
    if (!endpoint) {
      setStreamState('sample');
      return undefined;
    }

    setStreamState('connecting');
    const stream = new EventSource(endpoint);
    stream.onopen = () => setStreamState('live');
    stream.onmessage = (message) => {
      try {
        const event = JSON.parse(message.data);
        if (event?.schemaVersion === 1 && event.nodeId && event.signal) {
          setStreamState('live');
          setSourceMode('live');
          applyEvent(event);
        }
      } catch {
        setStreamState('invalid-event');
      }
    };
    stream.onerror = () => setStreamState('reconnecting');
    return () => stream.close();
  }, [applyEvent]);

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand-lockup"><div className="brand-mark"><Activity size={19} strokeWidth={2.3} /></div><div><div className="brand-name">Glassbox</div><div className="brand-caption">Reactive stream visualizer</div></div></div>
        <nav className="top-navigation" aria-label="Dashboard sections"><a href="#overview">Overview</a><a href="#pipeline">Pipeline</a><a href="#analytics">Analytics</a></nav>
        <div className="topbar-right"><div className="environment-chip"><span className="environment-dot" />{sourceMode === 'sample' ? 'SAMPLE MODE' : 'LIVE STREAM'}</div></div>
      </header>

      <section className="page-heading" id="overview">
        <div><div className="eyebrow">PIPELINE MONITOR <span>/</span> OVERVIEW</div><h1>Stream <span>topology</span></h1><p>Follow signals through your reactive pipeline in real time.</p></div>
        <div className="heading-actions"><button className="secondary-button" onClick={reset}><RotateCcw size={15} /> Reset view</button><button className="primary-button" onClick={() => { if (!playing && cursorRef.current >= streamEventsRef.current.length) { runScenario('full'); } else { setSourceMode('sample'); setPlaying((value) => !value); } }}><Radio size={15} />{playing ? 'Pause stream' : 'Replay stream'}</button></div>
      </section>

      <section className="metrics-row">
        <div className="metric-card"><div className="metric-label">STREAM STATUS</div><div className="metric-value status-value"><span className={`status-indicator ${activeNodes.length ? 'warning' : ''}`} />{activeNodes.some((node) => node.data.status === 'error') ? 'Error detected' : activeNodes.length ? 'Attention needed' : events.length ? 'Healthy' : 'Waiting'}</div><div className="metric-foot">{activeNodes.length ? `${activeNodes.length} operator needs attention` : events.length ? 'No warnings in current view' : 'No signals received yet'}</div></div>
        <div className="metric-card"><div className="metric-label">EVENTS RECEIVED</div><div className="metric-value">{String(events.length).padStart(2, '0')}<span className="metric-unit"> events</span></div><div className="metric-foot">{events.length ? `${traceCount} trace · ${latest?.thread || 'waiting for events'}` : 'Waiting for stream activity'}</div></div>
        <div className="metric-card"><div className="metric-label">ACTIVE TRACE</div><div className="metric-value trace-value">{latest?.traceId || '—'}</div><div className="metric-foot">Last signal <span className="inline-code">{latest?.signal || '—'}</span></div></div>
        <div className="metric-card"><div className="metric-label">EVENT SOURCE</div><div className="metric-value source-value"><span className="source-icon">{streamState === 'sample' ? <Wifi size={16} /> : <Radio size={16} />}</span>{sourceMode === 'sample' ? 'Sample replay' : streamState === 'live' ? 'Live SSE' : streamState === 'connecting' ? 'Connecting' : streamState === 'invalid-event' ? 'Invalid event' : 'Reconnecting'}</div><div className="metric-foot">{sourceMode === 'sample' ? 'Using local demonstration events' : streamState === 'live' ? 'Receiving server-sent events' : 'Waiting for event stream'}</div></div>
      </section>

      <section className="workspace-grid" id="pipeline">
        <div className="panel graph-panel">
          <div className="panel-heading"><div><div className="panel-title">Pipeline graph</div><div className="panel-subtitle">5 operators <span>·</span> 4 connections</div></div><div className="graph-tools"><span className="live-legend"><i /> LIVE SIGNAL</span></div></div>
          <div className="flow-wrap"><ReactFlow nodes={nodes} edges={edges.map((edge) => ({ ...edge, animated: playing || sourceMode === 'live' }))} nodeTypes={nodeTypes} fitView fitViewOptions={{ padding: 0.18 }} minZoom={0.4} maxZoom={1.5} proOptions={{ hideAttribution: true }} nodesDraggable={false} nodesConnectable={false} onNodeClick={(_, node) => setSelectedNode(node.id)} onPaneClick={() => setSelectedNode(null)}>
            <Background color="#cbd2ce" gap={22} size={1} /><Controls showInteractive={false} />
          </ReactFlow><div className="canvas-hint"><span className="canvas-hint-dot" /> Drag to pan <span>·</span> Scroll to zoom</div></div>
          <div className="graph-footer"><div className="footer-legend"><span><i className="legend-normal" />Normal</span><span><i className="legend-warning" />Backpressure</span><span><i className="legend-error" />Error</span></div><span className="updated-at"><Clock3 size={13} />{latest ? `Updated just now · seq ${latest.sequence}` : 'No events yet'}</span></div>
        </div>

        <aside className="panel activity-panel">
          <div className="panel-heading activity-heading"><div><div className="panel-title">{selectedNode ? `Events: ${selectedNode}` : 'Event timeline'}</div><div className="panel-subtitle">{selectedNode ? 'Click the canvas to show all events' : 'Click an operator to filter events'}</div></div><span className="event-count">{events.length}</span></div>
          <div className="event-list">
            {events.length === 0 ? <div className="empty-state"><div className="empty-icon"><Activity size={18} /></div><div className="empty-title">Waiting for signals</div><div className="empty-copy">Replay the sample stream to see events travel through the pipeline.</div><button className="text-button" onClick={() => runScenario('full')}><Play size={13} fill="currentColor" /> Play sample events</button></div> : events.filter((event) => !selectedNode || event.nodeId === selectedNode).map((event) => <div className={`event-row ${event.signal === 'onError' ? 'event-error' : ''}`} key={`${event.traceId}-${event.sequence}`}><div className="event-marker"><span /></div><div className="event-content"><div className="event-main"><span className="event-node">{event.nodeId}</span><span className={`signal-pill ${event.signal === 'onError' ? 'signal-danger' : event.signal === 'request' ? 'signal-request' : ''}`}>{event.signal}</span></div><div className="event-meta"><span>{event.thread}</span><span>seq {event.sequence}</span></div>{event.error && <div className="event-error-copy"><AlertTriangle size={12} />{event.error}</div>}</div></div>)}
          </div>
          <div className="activity-footer"><button className="text-button" onClick={() => setEvents([])}><RotateCcw size={13} /> Clear timeline</button><span><span className="feed-dot" /> {sourceMode === 'sample' ? 'Sample feed' : 'Live feed'}</span></div>
        </aside>
      </section>

      <section className="charts-grid" id="analytics" aria-label="Event breakdown">
        <div className="panel chart-panel">
          <div className="chart-heading"><div><h2>Events by operator</h2><p>Signals in the current timeline</p></div><span>{events.length} total</span></div>
          <div className="bar-chart">{operatorCounts.map((item) => <div className="chart-row" key={item.label}><span className="chart-label">{item.label}</span><div className="bar-track"><div className="bar-fill" style={{ width: `${item.count / maxOperatorCount * 100}%` }} /></div><span className="chart-count">{item.count}</span></div>)}</div>
        </div>
        <div className="panel chart-panel">
          <div className="chart-heading"><div><h2>Signal breakdown</h2><p>Signals in the current timeline</p></div></div>
          <div className="bar-chart">{signalCounts.map ( (item) => <div className="chart-row" key={item.label}><span className="chart-label">{item.label}</span><div className="bar-track"><div className={`bar-fill ${item.label === 'onError' ? 'bar-error' : ''}`} style={{ width: `${item.count / maxSignalCount * 100}%` }} /></div><span className="chart-count">{item.count}</span></div>)}</div>
        </div>
      </section>

      <section className="controls-row"><div className="controls-intro"><div className="control-icon"><Activity size={16} /></div><div><div className="control-title">Demo controls</div><div className="control-caption">Simulate stream behavior</div></div></div><div className="scenario-buttons"><button className="scenario-button" onClick={() => runScenario('full')}><Play size={13} /> Play all</button><button className="scenario-button" onClick={() => runScenario('error')}><AlertTriangle size={13} /> Trigger error</button><button className="scenario-button" onClick={() => runScenario('recovery')}><Check size={13} /> Recovery</button></div><label className="speed-control"><span>EVENT SPEED</span><select value={speed} onChange={(event) => setSpeed(Number(event.target.value))}><option value={1300}>Slow</option><option value={850}>Normal</option><option value={350}>Fast</option></select></label></section>
      <footer className="app-footer"><span>GLASSBOX <b>0.1.0</b></span><span><span className="footer-dot" /> {sourceMode === 'sample' ? 'Demo mode · local sample events' : 'Live event stream'}</span><span>Reactive stream monitor</span></footer>
    </main>
  );
}

export default App;
