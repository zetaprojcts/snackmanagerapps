import { Redirect } from "expo-router";
import React from "react";

import { useAuth } from "../features/auth/AuthProvider";

export default function RootIndex() {
  const { session, loading } = useAuth();

  if (loading) {
    return null;
  }

  return (
    <Redirect
      href={session ? "/(tabs)/devices" : "/login"}
    />
  );
}
