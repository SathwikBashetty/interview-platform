import React, { createContext, useContext, useState, useEffect, useRef } from "react";
import { sessionApi, challengeApi, configureAuth } from "../services/api";

const AppContext = createContext();

const getTodayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};

const getYesterdayKey = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};

export function AppProvider({ children }) {
  // ── User ──
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("im_user");
    return saved
      ? JSON.parse(saved)
      : { name: "Jane Doe", email: "jane@example.com", plan: "Free Plan" };
  });

  // ── Auth tokens ──
  const [token, setToken] = useState(
    () => localStorage.getItem("im_token") || null
  );
  const [refreshToken, setRefreshToken] = useState(
    () => localStorage.getItem("im_refresh_token") || null
  );

  // ── Sessions ──
  const [sessions, setSessions] = useState([]);

  // ── Streak ──
  const [streak, setStreak] = useState(() => {
    const saved = localStorage.getItem("im_streak");
    if (saved) return JSON.parse(saved);
    return { current: 1, longest: 1, lastActiveDate: getTodayKey() };
  });

  // ── Activity map ──
  const [activityMap, setActivityMap] = useState(() => {
    const saved = localStorage.getItem("im_activity");
    if (saved) return JSON.parse(saved);
    return { [getTodayKey()]: 1 };
  });

  // ── Daily challenge ──
  const [dailyChallenge, setDailyChallenge] = useState(() => {
    const savedDate = localStorage.getItem("im_challenge_date");
    const savedData = localStorage.getItem("im_challenge_data");
    if (savedDate === getTodayKey() && savedData) return JSON.parse(savedData);
    return null;
  });
  const [challengeLoading, setChallengeLoading] = useState(false);
  const [challengeError, setChallengeError] = useState(false);
  const [challengeCompleted, setChallengeCompleted] = useState(
    () => localStorage.getItem("im_challenge_completed") === getTodayKey()
  );
  const [challengeReview, setChallengeReview] = useState(() => {
    const savedDate = localStorage.getItem("im_challenge_completed");
    const savedReview = localStorage.getItem("im_challenge_review");
    if (savedDate === getTodayKey() && savedReview) return JSON.parse(savedReview);
    return null;
  });

  // ── Persist ──
  useEffect(() => {
    localStorage.setItem("im_streak", JSON.stringify(streak));
  }, [streak]);
  useEffect(() => {
    localStorage.setItem("im_activity", JSON.stringify(activityMap));
  }, [activityMap]);
  useEffect(() => {
    if (token) localStorage.setItem("im_token", token);
  }, [token]);
  useEffect(() => {
    if (refreshToken) localStorage.setItem("im_refresh_token", refreshToken);
  }, [refreshToken]);
  useEffect(() => {
    if (user) localStorage.setItem("im_user", JSON.stringify(user));
  }, [user]);

  // ── Load sessions from backend when token is available ──
  useEffect(() => {
    if (token) {
      sessionApi
        .getAll(token)
        .then((data) => {
          if (Array.isArray(data)) setSessions(data);
        })
        .catch(() => {});
    }
  }, [token]);

  // ── Fetch daily challenge on mount ──
  useEffect(() => {
    const savedDate = localStorage.getItem("im_challenge_date");
    if (savedDate === getTodayKey() && dailyChallenge) return;
    fetchDailyChallenge();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const fetchDailyChallenge = async () => {
    setChallengeLoading(true);
    setChallengeError(false);
    try {
      // Try backend first (backend calls Claude server-side)
      if (token) {
        const data = await challengeApi.getToday(token);
        if (data && data.title) {
          setDailyChallenge(data);
          localStorage.setItem("im_challenge_date", getTodayKey());
          localStorage.setItem("im_challenge_data", JSON.stringify(data));
          return;
        }
      }
    } catch {
      setChallengeError(true);
    } finally {
      setChallengeLoading(false);
    }
  };

  // ── Wire up the API auto-refresh interceptor ──
  const refreshTokenRef = useRef(refreshToken);
  useEffect(() => { refreshTokenRef.current = refreshToken; }, [refreshToken]);

  useEffect(() => {
    configureAuth({
      getRefreshToken: () => refreshTokenRef.current,
      onTokenRefresh: (newToken) => {
        setToken(newToken);
        localStorage.setItem("im_token", newToken);
      },
      onLogout: () => {
        setToken(null);
        setRefreshToken(null);
        setSessions([]);
        localStorage.removeItem("im_token");
        localStorage.removeItem("im_refresh_token");
        localStorage.removeItem("im_user");
        window.location.href = "/";
      },
    });
  }, []);

  // ── Login ──
  const loginUser = (userData, accessToken, refreshTok) => {
    setUser(userData);
    setToken(accessToken);
    setRefreshToken(refreshTok);
  };

  // ── Logout ──
  const logoutUser = () => {
    setUser({ name: "Jane Doe", email: "jane@example.com", plan: "Free Plan" });
    setToken(null);
    setRefreshToken(null);
    setSessions([]);
    localStorage.removeItem("im_token");
    localStorage.removeItem("im_refresh_token");
    localStorage.removeItem("im_user");
  };

  // ── Add session + streak + activity ──
  const addSession = async (session) => {
    const todayKey = getTodayKey();
    const yesterdayKey = getYesterdayKey();

    setActivityMap((prev) => ({
      ...prev,
      [todayKey]: (prev[todayKey] || 0) + 1,
    }));

    setStreak((prev) => {
      if (prev.lastActiveDate === todayKey) {
        return { ...prev, longest: Math.max(prev.longest, prev.current) };
      } else if (prev.lastActiveDate === yesterdayKey) {
        const n = prev.current + 1;
        return {
          current: n,
          longest: Math.max(prev.longest, n),
          lastActiveDate: todayKey,
        };
      } else {
        return {
          current: 1,
          longest: Math.max(prev.longest, 1),
          lastActiveDate: todayKey,
        };
      }
    });

    const newSession = {
      ...session,
      id: Date.now(),
      date: new Date().toISOString(),
    };
    setSessions((prev) => [newSession, ...prev]);

    // Save to backend if logged in
    if (token) {
      try {
        await sessionApi.save(session, token);
      } catch {}
    }
  };

  // ── Complete daily challenge ──
  const completeDailyChallenge = (review) => {
    setChallengeCompleted(true);
    setChallengeReview(review);
    localStorage.setItem("im_challenge_completed", getTodayKey());
    localStorage.setItem("im_challenge_review", JSON.stringify(review));
    addSession({
      type: dailyChallenge?.type || "coding",
      question: `Daily Challenge: ${dailyChallenge?.title}`,
      score: review?.score || 7,
    });
  };

  return (
    <AppContext.Provider
      value={{
        user,
        token,
        loginUser,
        logoutUser,
        sessions,
        addSession,
        streak,
        activityMap,
        dailyChallenge,
        challengeLoading,
        challengeError,
        challengeCompleted,
        challengeReview,
        completeDailyChallenge,
        refetchChallenge: fetchDailyChallenge,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);