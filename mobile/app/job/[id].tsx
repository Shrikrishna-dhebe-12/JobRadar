import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { api } from "../../lib/api";

type JobDetail = {
  id: string;
  title: string;
  company: string;
  location?: string;
  remote?: boolean;
  description?: string;
  salary_min?: number;
  salary_max?: number;
  currency?: string;
  match_score?: number;
  tags?: string[];
  url?: string;
};

export default function JobDetailScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = String(params.id ?? "");
  const [job, setJob] = useState<JobDetail | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) {
      setError("Missing job id");
      setLoading(false);
      return;
    }
    try {
      setError(null);
      const data = await api.getJob(id);
      setJob(data);
    } catch (err: any) {
      setError(err?.message ?? "Failed to load job");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (error || !job) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>{error ?? "Job not found"}</Text>
        <Pressable style={styles.back} onPress={() => router.back()}>
          <Text style={styles.backText}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  const salary =
    job.salary_min || job.salary_max
      ? `${job.currency ?? ""} ${job.salary_min ?? "?"} - ${job.salary_max ?? "?"}`.trim()
      : null;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Pressable style={styles.back} onPress={() => router.back()}>
        <Text style={styles.backText}>← Back</Text>
      </Pressable>
      <Text style={styles.title}>{job.title}</Text>
      <Text style={styles.company}>{job.company}</Text>
      <Text style={styles.meta}>
        {job.location ?? "Remote"}
        {job.remote ? " • Remote" : ""}
      </Text>
      {typeof job.match_score === "number" ? (
        <Text style={styles.score}>
          Match score: {job.match_score.toFixed(0)}%
        </Text>
      ) : null}
      {salary ? <Text style={styles.salary}>{salary}</Text> : null}
      {job.tags && job.tags.length > 0 ? (
        <View style={styles.tags}>
          {job.tags.map((tag) => (
            <View key={tag} style={styles.tag}>
              <Text style={styles.tagText}>{tag}</Text>
            </View>
          ))}
        </View>
      ) : null}
      <Text style={styles.sectionTitle}>Description</Text>
      <Text style={styles.description}>
        {job.description ?? "No description provided."}
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, backgroundColor: "#f6f7f9" },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  back: { marginBottom: 16, alignSelf: "flex-start" },
  backText: { color: "#2b6cb0", fontSize: 15 },
  title: { fontSize: 24, fontWeight: "700" },
  company: { fontSize: 16, color: "#4a5568", marginTop: 4 },
  meta: { fontSize: 14, color: "#718096", marginTop: 6 },
  score: { fontSize: 14, color: "#2f855a", fontWeight: "600", marginTop: 8 },
  salary: { fontSize: 15, color: "#2d3748", marginTop: 8 },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 },
  tag: {
    backgroundColor: "#e6f0fa",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  tagText: { color: "#2b6cb0", fontSize: 12 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    marginTop: 20,
    marginBottom: 8,
  },
  description: { fontSize: 15, lineHeight: 22, color: "#2d3748" },
  error: { color: "#c53030", fontSize: 15 },
});