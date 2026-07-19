/**
 * LAN Screen Share — Server
 *
 * One-to-one connection UI. The server accepts a single client at a
 * time; while one is connected it is "busy" and refuses others. The
 * connection lifecycle lives in useServer (the seam for the future
 * native transport that will carry screen, audio and input).
 *
 * @format
 */

import { useEffect, useState } from 'react';
import {
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { SERVER_PORT, useServer, type Client, type Server } from './src/useServer';

function App() {
  const isDarkMode = useColorScheme() === 'dark';

  return (
    <SafeAreaProvider>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
      <AppContent isDarkMode={isDarkMode} />
    </SafeAreaProvider>
  );
}

function AppContent({ isDarkMode }: { isDarkMode: boolean }) {
  const insets = useSafeAreaInsets();
  const theme = isDarkMode ? darkTheme : lightTheme;
  const server = useServer();

  return (
    <View
      style={[
        styles.root,
        { backgroundColor: theme.bg, paddingTop: insets.top + 16 },
      ]}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={[styles.title, { color: theme.text }]}>
            Screen Share Server
          </Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>
            LAN · port {SERVER_PORT}
          </Text>
        </View>
        <StatusBadge status={server.status} theme={theme} />
      </View>

      <View style={styles.controls}>
        <ActionButton
          label="Start Server"
          variant="primary"
          grow
          disabled={server.status !== 'stopped'}
          onPress={server.start}
          theme={theme}
        />
        <ActionButton
          label="Stop Server"
          variant="danger"
          grow
          disabled={server.status === 'stopped'}
          onPress={server.stop}
          theme={theme}
        />
      </View>

      <Text style={[styles.sectionTitle, { color: theme.text }]}>
        Connection
      </Text>

      <ConnectionCard server={server} theme={theme} />

      {__DEV__ && server.status === 'listening' && (
        <Pressable
          onPress={server.simulateConnect}
          style={({ pressed }) => [
            styles.devButton,
            { borderColor: theme.border, opacity: pressed ? 0.6 : 1 },
          ]}>
          <Text style={[styles.devButtonText, { color: theme.textMuted }]}>
            ⚙ Simulate incoming client
          </Text>
        </Pressable>
      )}
    </View>
  );
}

function ConnectionCard({ server, theme }: { server: Server; theme: Theme }) {
  if (server.status === 'stopped') {
    return (
      <View style={[styles.card, styles.stateCard, { backgroundColor: theme.card }]}>
        <Text style={[styles.stateTitle, { color: theme.textMuted }]}>
          Server offline
        </Text>
        <Text style={[styles.stateBody, { color: theme.textMuted }]}>
          Start the server to begin listening for a client on the LAN.
        </Text>
      </View>
    );
  }

  if (server.status === 'listening' || !server.client) {
    return (
      <View style={[styles.card, styles.stateCard, { backgroundColor: theme.card }]}>
        <View style={styles.waitingRow}>
          <View style={[styles.dot, { backgroundColor: theme.warning }]} />
          <Text style={[styles.stateTitle, { color: theme.text }]}>
            Waiting for a client…
          </Text>
        </View>
        <Text style={[styles.stateBody, { color: theme.textMuted }]}>
          Listening on port {SERVER_PORT}. One client can connect at a time.
        </Text>
      </View>
    );
  }

  return <ConnectedClient client={server.client} theme={theme} onDisconnect={server.disconnectClient} />;
}

function ConnectedClient({
  client,
  theme,
  onDisconnect,
}: {
  client: Client;
  theme: Theme;
  onDisconnect: () => void;
}) {
  const elapsed = useElapsed(client.connectedAt);

  return (
    <View style={[styles.card, { backgroundColor: theme.card }]}>
      <View style={styles.clientHead}>
        <View style={[styles.dot, { backgroundColor: theme.success }]} />
        <Text style={[styles.clientName, { color: theme.text }]}>
          {client.name}
        </Text>
      </View>

      <View style={styles.metaGrid}>
        <Meta label="Address" value={client.address} theme={theme} />
        <Meta label="Connected" value={elapsed} theme={theme} />
      </View>

      <View style={[styles.busyNote, { backgroundColor: theme.pill }]}>
        <Text style={[styles.busyText, { color: theme.textMuted }]}>
          Server busy — not accepting other clients.
        </Text>
      </View>
      
      <ActionButton
        label="Disconnect Client"
        variant="primary"
        onPress={onDisconnect}
        theme={theme}
      />
    </View>
  );
}

function Meta({
  label,
  value,
  theme,
}: {
  label: string;
  value: string;
  theme: Theme;
}) {
  return (
    <View style={styles.meta}>
      <Text style={[styles.metaLabel, { color: theme.textMuted }]}>{label}</Text>
      <Text style={[styles.metaValue, { color: theme.text }]}>{value}</Text>
    </View>
  );
}

function StatusBadge({
  status,
  theme,
}: {
  status: Server['status'];
  theme: Theme;
}) {
  const map = {
    stopped: { label: 'Offline', color: theme.danger },
    listening: { label: 'Listening', color: theme.warning },
    connected: { label: 'Connected', color: theme.success },
  } as const;
  const { label, color } = map[status];

  return (
    <View style={[styles.badge, { backgroundColor: theme.card }]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.badgeText, { color: theme.text }]}>{label}</Text>
    </View>
  );
}

function ActionButton({
  label,
  variant,
  disabled,
  grow,
  onPress,
  theme,
}: {
  label: string;
  variant: 'primary' | 'danger';
  disabled?: boolean;
  grow?: boolean;
  onPress: () => void;
  theme: Theme;
}) {
  const base = variant === 'primary' ? theme.accent : theme.danger;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        grow && styles.grow,
        {
          backgroundColor: base,
          opacity: disabled ? 0.4 : pressed ? 0.85 : 1,
        },
      ]}>
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

/** Live "Xm Ys" elapsed string, ticking once per second. */
function useElapsed(since: number): string {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const secs = Math.max(0, Math.floor((now - since) / 1000));
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

type Theme = {
  bg: string;
  card: string;
  text: string;
  textMuted: string;
  accent: string;
  success: string;
  warning: string;
  danger: string;
  border: string;
  pill: string;
};

const lightTheme: Theme = {
  bg: '#f4f5f7',
  card: '#ffffff',
  text: '#1a1a1f',
  textMuted: '#6b7280',
  accent: '#2563eb',
  success: '#16a34a',
  warning: '#d97706',
  danger: '#dc2626',
  border: '#d1d5db',
  pill: '#eef0f3',
};

const darkTheme: Theme = {
  bg: '#0f1115',
  card: '#1a1d24',
  text: '#f3f4f6',
  textMuted: '#9ca3af',
  accent: '#3b82f6',
  success: '#22c55e',
  warning: '#f59e0b',
  danger: '#ef4444',
  border: '#2d323b',
  pill: '#242832',
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  headerText: {
    flexShrink: 1,
    paddingRight: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 13,
    fontWeight: '600',
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 999,
    marginRight: 8,
  },
  controls: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 28,
  },
  button: {
    // flex: 1,
    // minHeight: 48,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grow: {
    flexGrow: 1,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
    textAlign: 'center',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  card: {
    borderRadius: 14,
    padding: 18,
  },
  stateCard: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  stateTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 6,
  },
  stateBody: {
    fontSize: 13,
    textAlign: 'center',
    maxWidth: 280,
    lineHeight: 18,
  },
  waitingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  clientHead: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  clientName: {
    fontSize: 18,
    fontWeight: '700',
  },
  metaGrid: {
    flexDirection: 'row',
    gap: 24,
    marginBottom: 16,
  },
  meta: {},
  metaLabel: {
    fontSize: 12,
    marginBottom: 3,
  },
  metaValue: {
    fontSize: 15,
    fontWeight: '600',
  },
  busyNote: {
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 16,
  },
  busyText: {
    fontSize: 12,
  },
  devButton: {
    marginTop: 12,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
  },
  devButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
});

export default App;
