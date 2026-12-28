<<<<<<< HEAD
import { useEffect, useState } from "react";
// @ts-ignore: react-native types are provided by the React Native/Expo installation.
import { ActivityIndicator, Alert, Linking, Pressable, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TextInput, View } from "react-native";

import { getJobs, getStats, triggerScan, setApiKey } from "./src/api/client";
import type { Job, JobStats } from "./src/types/job";

export default function App() {
  const [keyInput, setKeyInput] = useState("");
  const [jobs, setJobs] = useState<Job[]>([]);
  const [stats, setStats] = useState<JobStats | null>(null);
  const [selected, setSelected] = useState<Job | null>(null);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState("");

  async function loadJobs(nextPage = 1) {
    setLoading(true);
    setError("");

    try {
      const [list, summary] = await Promise.all([
        getJobs(nextPage),
        getStats(),
      ]);

      setJobs((previous) =>
        nextPage === 1
          ? list.items
          : [...previous, ...list.items]
      );

      setStats(summary);
      setPage(nextPage);
      setTotal(list.total);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not connect to backend"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadJobs();
  }, []);

  async function runScan() {
    setScanning(true);

    try {
      await triggerScan();
      Alert.alert("JobRadar", "Scan requested.");
      await loadJobs();
    } catch {
      Alert.alert(
        "Scan failed",
        "Check the backend and n8n webhook configuration."
      );
    } finally {
      setScanning(false);
    }
  }

  async function openListing(url: string) {
    if (!/^https?:\/\//i.test(url)) {
      Alert.alert("Invalid link");
      return;
    }

    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert("Could not open listing");
    }
  }

  const filtered = jobs.filter((job) =>
    `${job.title} ${job.company ?? ""} ${job.location ?? ""}`
      .toLowerCase()
      .includes(query.trim().toLowerCase())
  );

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.header}>
        <View style={styles.logo}>
          <Text style={styles.logoText}>jr.</Text>
        </View>
        <Text style={styles.brand}>JobRadar</Text>
      </View>

      {selected ? (
        <ScrollView contentContainerStyle={styles.content}>
          <Pressable onPress={() => setSelected(null)}>
            <Text style={styles.link}>← Back to jobs</Text>
          </Pressable>

          <Text style={styles.heading}>{selected.title}</Text>
          <Text style={styles.muted}>
            {selected.company ?? "Unknown company"} ·{" "}
            {selected.location ?? "Unknown location"}
          </Text>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Match score</Text>
            <Text style={styles.score}>
              {selected.match_score ?? "—"}/10
            </Text>
            <Text style={styles.body}>
              {selected.match_reason ?? "Not scored yet"}
            </Text>
          </View>

          <Text style={styles.cardTitle}>Job description</Text>
          <Text style={styles.body}>
            {selected.description ?? "No description provided."}
          </Text>

          <Pressable
            style={styles.button}
            onPress={() => void openListing(selected.url)}
          >
            <Text style={styles.buttonText}>Open job listing</Text>
          </Pressable>
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.heading}>Job Dashboard</Text>
          <Text style={styles.muted}>
            Your latest opportunities
          </Text>

          <View style={styles.statsRow}>
            {[
              ["Total", stats?.total_jobs],
              ["Strong", stats?.strong_matches],
              ["Today", stats?.jobs_today],
            ].map(([label, value]) => (
              <View key={String(label)} style={styles.stat}>
                <Text style={styles.muted}>{label}</Text>
                <Text style={styles.statNumber}>{value ?? "—"}</Text>
              </View>
            ))}
          </View>

          <TextInput
            style={styles.input}
            placeholder="API key"
            secureTextEntry
            autoCapitalize="none"
            value={keyInput}
            onChangeText={setKeyInput}
          />
          <Pressable style={styles.button} onPress={() => {
            setApiKey(keyInput);
            setKeyInput("");
            void loadJobs();
          }}>
            <Text style={styles.buttonText}>Connect</Text>
          </Pressable>
          <TextInput
            style={styles.input}
            placeholder="Search title or company"
            value={query}
            onChangeText={setQuery}
          />

          <Pressable
            style={styles.button}
            onPress={() => void runScan()}
            disabled={scanning}
          >
            <Text style={styles.buttonText}>
              {scanning ? "Starting scan…" : "Run scan"}
            </Text>
          </Pressable>

          <Text style={styles.section}>Recommended jobs</Text>

          {loading && <ActivityIndicator color="#3157d5" />}

          {!!error && (
            <View style={styles.card}>
              <Text style={styles.error}>{error}</Text>
              <Pressable onPress={() => void loadJobs()}>
                <Text style={styles.link}>Retry</Text>
              </Pressable>
            </View>
          )}

          {!loading && !error && filtered.length === 0 && (
            <Text style={styles.muted}>No jobs found.</Text>
          )}

          {filtered.map((job) => (
            <Pressable
              key={job.id}
              style={styles.card}
              onPress={() => setSelected(job)}
            >
              <Text style={styles.cardTitle}>{job.title}</Text>
              <Text style={styles.muted}>
                {job.company ?? "Unknown company"} ·{" "}
                {job.location ?? "Unknown location"}
              </Text>
              <Text style={styles.score}>
                {job.match_score === null
                  ? "Not scored"
                  : `${job.match_score}/10 match`}
              </Text>
              <Text style={styles.link}>View details →</Text>
            </Pressable>
          ))}

          {jobs.length < total && !loading && (
            <Pressable
              style={styles.button}
              onPress={() => void loadJobs(page + 1)}
            >
              <Text style={styles.buttonText}>Load more</Text>
            </Pressable>
          )}

          <Pressable onPress={() => void loadJobs()}>
            <Text style={styles.link}>Refresh dashboard</Text>
          </Pressable>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#f6f8fb",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 16,
    backgroundColor: "#ffffff",
  },
  logo: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: "#182230",
    alignItems: "center",
    justifyContent: "center",
  },
  logoText: {
    color: "#69e6ad",
    fontSize: 17,
    fontWeight: "800",
  },
  brand: {
    fontSize: 19,
    fontWeight: "700",
    color: "#182230",
  },
  content: {
    padding: 20,
    gap: 14,
    paddingBottom: 40,
  },
  heading: {
    fontSize: 28,
    fontWeight: "700",
    color: "#182230",
  },
  muted: {
    color: "#667085",
    fontSize: 14,
  },
  statsRow: {
    flexDirection: "row",
    gap: 8,
  },
  stat: {
    flex: 1,
    backgroundColor: "#ffffff",
    borderRadius: 12,
    padding: 12,
  },
  statNumber: {
    fontSize: 23,
    fontWeight: "700",
    color: "#3157d5",
  },
  input: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#dce2eb",
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
  },
  button: {
    backgroundColor: "#3157d5",
    borderRadius: 10,
    padding: 13,
    alignItems: "center",
  },
  buttonText: {
    color: "#ffffff",
    fontWeight: "700",
  },
  section: {
    fontSize: 20,
    fontWeight: "700",
    color: "#182230",
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 14,
    padding: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: "#e5e9f0",
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#182230",
  },
  score: {
    color: "#087443",
    fontWeight: "700",
  },
  body: {
    color: "#344054",
    fontSize: 16,
    lineHeight: 24,
  },
  link: {
    color: "#3157d5",
    fontWeight: "600",
    paddingVertical: 4,
  },
  error: {
    color: "#b42318",
  },
=======
import { useEffect, useState } from "react";
// @ts-ignore: react-native types are provided by the React Native/Expo installation.
import { ActivityIndicator, Alert, Linking, Pressable, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TextInput, View } from "react-native";

import { getJobs, getStats, triggerScan, setApiKey } from "./src/api/client";
import type { Job, JobStats } from "./src/types/job";

export default function App() {
  const [keyInput, setKeyInput] = useState("");
  const [jobs, setJobs] = useState<Job[]>([]);
  const [stats, setStats] = useState<JobStats | null>(null);
  const [selected, setSelected] = useState<Job | null>(null);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState("");

  async function loadJobs(nextPage = 1) {
    setLoading(true);
    setError("");

    try {
      const [list, summary] = await Promise.all([
        getJobs(nextPage),
        getStats(),
      ]);

      setJobs((previous) =>
        nextPage === 1
          ? list.items
          : [...previous, ...list.items]
      );

      setStats(summary);
      setPage(nextPage);
      setTotal(list.total);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not connect to backend"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadJobs();
  }, []);

  async function runScan() {
    setScanning(true);

    try {
      await triggerScan();
      Alert.alert("JobRadar", "Scan requested.");
      await loadJobs();
    } catch {
      Alert.alert(
        "Scan failed",
        "Check the backend and n8n webhook configuration."
      );
    } finally {
      setScanning(false);
    }
  }

  async function openListing(url: string) {
    if (!/^https?:\/\//i.test(url)) {
      Alert.alert("Invalid link");
      return;
    }

    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert("Could not open listing");
    }
  }

  const filtered = jobs.filter((job) =>
    `${job.title} ${job.company ?? ""} ${job.location ?? ""}`
      .toLowerCase()
      .includes(query.trim().toLowerCase())
  );

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.header}>
        <View style={styles.logo}>
          <Text style={styles.logoText}>jr.</Text>
        </View>
        <Text style={styles.brand}>JobRadar</Text>
      </View>

      {selected ? (
        <ScrollView contentContainerStyle={styles.content}>
          <Pressable onPress={() => setSelected(null)}>
            <Text style={styles.link}>← Back to jobs</Text>
          </Pressable>

          <Text style={styles.heading}>{selected.title}</Text>
          <Text style={styles.muted}>
            {selected.company ?? "Unknown company"} ·{" "}
            {selected.location ?? "Unknown location"}
          </Text>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Match score</Text>
            <Text style={styles.score}>
              {selected.match_score ?? "—"}/10
            </Text>
            <Text style={styles.body}>
              {selected.match_reason ?? "Not scored yet"}
            </Text>
          </View>

          <Text style={styles.cardTitle}>Job description</Text>
          <Text style={styles.body}>
            {selected.description ?? "No description provided."}
          </Text>

          <Pressable
            style={styles.button}
            onPress={() => void openListing(selected.url)}
          >
            <Text style={styles.buttonText}>Open job listing</Text>
          </Pressable>
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.heading}>Job Dashboard</Text>
          <Text style={styles.muted}>
            Your latest opportunities
          </Text>

          <View style={styles.statsRow}>
            {[
              ["Total", stats?.total_jobs],
              ["Strong", stats?.strong_matches],
              ["Today", stats?.jobs_today],
            ].map(([label, value]) => (
              <View key={String(label)} style={styles.stat}>
                <Text style={styles.muted}>{label}</Text>
                <Text style={styles.statNumber}>{value ?? "—"}</Text>
              </View>
            ))}
          </View>

          <TextInput
            style={styles.input}
            placeholder="API key"
            secureTextEntry
            autoCapitalize="none"
            value={keyInput}
            onChangeText={setKeyInput}
          />
          <Pressable style={styles.button} onPress={() => {
            setApiKey(keyInput);
            setKeyInput("");
            void loadJobs();
          }}>
            <Text style={styles.buttonText}>Connect</Text>
          </Pressable>
          <TextInput
            style={styles.input}
            placeholder="Search title or company"
            value={query}
            onChangeText={setQuery}
          />

          <Pressable
            style={styles.button}
            onPress={() => void runScan()}
            disabled={scanning}
          >
            <Text style={styles.buttonText}>
              {scanning ? "Starting scan…" : "Run scan"}
            </Text>
          </Pressable>

          <Text style={styles.section}>Recommended jobs</Text>

          {loading && <ActivityIndicator color="#3157d5" />}

          {!!error && (
            <View style={styles.card}>
              <Text style={styles.error}>{error}</Text>
              <Pressable onPress={() => void loadJobs()}>
                <Text style={styles.link}>Retry</Text>
              </Pressable>
            </View>
          )}

          {!loading && !error && filtered.length === 0 && (
            <Text style={styles.muted}>No jobs found.</Text>
          )}

          {filtered.map((job) => (
            <Pressable
              key={job.id}
              style={styles.card}
              onPress={() => setSelected(job)}
            >
              <Text style={styles.cardTitle}>{job.title}</Text>
              <Text style={styles.muted}>
                {job.company ?? "Unknown company"} ·{" "}
                {job.location ?? "Unknown location"}
              </Text>
              <Text style={styles.score}>
                {job.match_score === null
                  ? "Not scored"
                  : `${job.match_score}/10 match`}
              </Text>
              <Text style={styles.link}>View details →</Text>
            </Pressable>
          ))}

          {jobs.length < total && !loading && (
            <Pressable
              style={styles.button}
              onPress={() => void loadJobs(page + 1)}
            >
              <Text style={styles.buttonText}>Load more</Text>
            </Pressable>
          )}

          <Pressable onPress={() => void loadJobs()}>
            <Text style={styles.link}>Refresh dashboard</Text>
          </Pressable>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#f6f8fb",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 16,
    backgroundColor: "#ffffff",
  },
  logo: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: "#182230",
    alignItems: "center",
    justifyContent: "center",
  },
  logoText: {
    color: "#69e6ad",
    fontSize: 17,
    fontWeight: "800",
  },
  brand: {
    fontSize: 19,
    fontWeight: "700",
    color: "#182230",
  },
  content: {
    padding: 20,
    gap: 14,
    paddingBottom: 40,
  },
  heading: {
    fontSize: 28,
    fontWeight: "700",
    color: "#182230",
  },
  muted: {
    color: "#667085",
    fontSize: 14,
  },
  statsRow: {
    flexDirection: "row",
    gap: 8,
  },
  stat: {
    flex: 1,
    backgroundColor: "#ffffff",
    borderRadius: 12,
    padding: 12,
  },
  statNumber: {
    fontSize: 23,
    fontWeight: "700",
    color: "#3157d5",
  },
  input: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#dce2eb",
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
  },
  button: {
    backgroundColor: "#3157d5",
    borderRadius: 10,
    padding: 13,
    alignItems: "center",
  },
  buttonText: {
    color: "#ffffff",
    fontWeight: "700",
  },
  section: {
    fontSize: 20,
    fontWeight: "700",
    color: "#182230",
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 14,
    padding: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: "#e5e9f0",
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#182230",
  },
  score: {
    color: "#087443",
    fontWeight: "700",
  },
  body: {
    color: "#344054",
    fontSize: 16,
    lineHeight: 24,
  },
  link: {
    color: "#3157d5",
    fontWeight: "600",
    paddingVertical: 4,
  },
  error: {
    color: "#b42318",
  },
>>>>>>> 627fa8ab (deployment add to JobRadar)
});