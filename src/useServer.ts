/**
 * useServer — the server's connection state machine.
 *
 * This is the seam between the UI and the (future) native transport.
 * Right now the lifecycle is driven by local state + a dev simulator;
 * when the native socket module lands, its start/stop calls and its
 * connect/disconnect events map directly onto the actions and setters
 * below — the UI shouldn't need to change.
 *
 * Constraint: one client at a time. While a client is connected the
 * server is "busy" and will not accept another until it disconnects.
 *
 * @format
 */

import { useCallback, useEffect, useRef, useState } from 'react';

export const SERVER_PORT = 7000;

export type ServerStatus =
  | 'stopped' // not listening
  | 'listening' // up, waiting for a client
  | 'connected'; // exactly one client attached

export type Client = {
  name: string;
  address: string;
  connectedAt: number; // epoch ms
};

export type Server = {
  status: ServerStatus;
  client: Client | null;
  /** Begin listening for a single incoming client. */
  start: () => void;
  /** Stop listening and drop any connected client. */
  stop: () => void;
  /** Drop the current client but keep listening for the next one. */
  disconnectClient: () => void;

  // --- placeholder hooks: remove once the native transport drives events ---
  /** DEV ONLY: simulate a client connecting. No-op unless listening. */
  simulateConnect: () => void;
};

// Stand-in identities for the dev simulator until real clients report in.
const SAMPLE_CLIENTS: Omit<Client, 'connectedAt'>[] = [
  { name: 'Anna — Laptop', address: '192.168.1.57' },
  { name: 'Conference Room TV', address: '192.168.1.42' },
  { name: 'Dev Machine', address: '192.168.1.23' },
];

export function useServer(): Server {
  const [status, setStatus] = useState<ServerStatus>('stopped');
  const [client, setClient] = useState<Client | null>(null);
  const pickRef = useRef(0);

  const start = useCallback(() => {
    // TODO(native): open the TCP listener on SERVER_PORT here.
    setStatus(prev => (prev === 'stopped' ? 'listening' : prev));
  }, []);

  const stop = useCallback(() => {
    // TODO(native): close the listener and the active socket here.
    setClient(null);
    setStatus('stopped');
  }, []);

  const disconnectClient = useCallback(() => {
    // TODO(native): close the active socket, keep the listener open.
    setClient(null);
    setStatus(prev => (prev === 'connected' ? 'listening' : prev));
  }, []);

  const simulateConnect = useCallback(() => {
    // Enforce the one-at-a-time rule: only accept while listening.
    setStatus(prev => {
      if (prev !== 'listening') {
        return prev;
      }
      const sample = SAMPLE_CLIENTS[pickRef.current % SAMPLE_CLIENTS.length];
      pickRef.current += 1;
      setClient({ ...sample, connectedAt: Date.now() });
      return 'connected';
    });
  }, []);

  // Nothing to tear down yet; placeholder for the native listener cleanup.
  useEffect(() => {
    return () => {
      // TODO(native): ensure the listener/socket are closed on unmount.
    };
  }, []);

  return {
    status,
    client,
    start,
    stop,
    disconnectClient,
    simulateConnect,
  };
}
