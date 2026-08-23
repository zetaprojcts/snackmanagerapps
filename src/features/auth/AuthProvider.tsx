import { useQueryClient } from "@tanstack/react-query";
import type { Session, User } from "@supabase/supabase-js";
import * as Linking from "expo-linking";
import {
  createContext,
  PropsWithChildren,
  useContext,
  useEffect,
  useState,
} from "react";

import { supabase } from "../../lib/supabase";

type AuthContextValue = {
  session: Session | null;
  user: User | null;
  loading: boolean;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const getAuthCallbackParams = (url: string) => {
  const [baseWithQuery, fragment = ""] = url.split("#");
  const query = baseWithQuery.includes("?")
    ? baseWithQuery.slice(baseWithQuery.indexOf("?") + 1)
    : "";
  const params = new URLSearchParams(query);
  const fragmentParams = new URLSearchParams(fragment);

  fragmentParams.forEach((value, key) => {
    if (!params.has(key)) {
      params.set(key, value);
    }
  });

  return params;
};

const handleAuthCallbackUrl = async (url: string | null) => {
  if (!url) return;

  const params = getAuthCallbackParams(url);
  const errorDescription = params.get("error_description");

  if (errorDescription) {
    console.error("Callback autentikasi gagal:", errorDescription);
    return;
  }

  const code = params.get("code");
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      console.error("Gagal menyelesaikan callback autentikasi:", error.message);
    }
    return;
  }

  const accessToken = params.get("access_token");
  const refreshToken = params.get("refresh_token");

  if (!accessToken || !refreshToken) {
    return;
  }

  const { error } = await supabase.auth.setSession({
    access_token: accessToken,
    refresh_token: refreshToken,
  });

  if (error) {
    console.error("Gagal membuat sesi dari callback autentikasi:", error.message);
  }
};

export function AuthProvider({ children }: PropsWithChildren) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let disposed = false;
    let transitionId = 0;
    let committedUserId: string | null = null;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      const nextUserId = nextSession?.user.id ?? null;
      const currentTransitionId = ++transitionId;

      if (nextUserId === committedUserId) {
        setSession(nextSession);
        setLoading(false);

        if (event === "USER_UPDATED" && nextUserId) {
          void queryClient.invalidateQueries({
            queryKey: ["tenant", nextUserId, "profile"],
          });
        }

        return;
      }

      setLoading(true);

      void queryClient
        .cancelQueries()
        .catch((error) => {
          console.error("Gagal membatalkan query session:", error);
        })
        .finally(() => {
          if (disposed || currentTransitionId !== transitionId) {
            return;
          }

          queryClient.clear();
          committedUserId = nextUserId;
          setSession(nextSession);
          setLoading(false);
        });
    });

    void supabase.auth
      .getSession()
      .then(({ error }) => {
        if (error && !disposed) {
          console.error("Gagal memulihkan sesi login:", error.message);
          setLoading(false);
        }
      })
      .catch((error) => {
        if (!disposed) {
          console.error("Gagal memulihkan sesi login:", error);
          setLoading(false);
        }
      });

    void Linking.getInitialURL()
      .then((url) => handleAuthCallbackUrl(url))
      .catch((error) => {
        console.error("Gagal membaca auth deep link awal:", error);
      });

    const linkingSubscription = Linking.addEventListener("url", ({ url }) => {
      void handleAuthCallbackUrl(url);
    });

    return () => {
      disposed = true;
      transitionId += 1;
      subscription.unsubscribe();
      linkingSubscription.remove();
    };
  }, [queryClient]);

  const signOut = async () => {
    setLoading(true);

    try {
      const { error } = await supabase.auth.signOut();

      if (error) {
        throw error;
      }
    } catch (error) {
      setLoading(false);
      throw new Error(
        error instanceof Error ? error.message : "Gagal keluar dari akun.",
      );
    }
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        loading,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth harus digunakan di dalam AuthProvider.");
  }

  return context;
}
