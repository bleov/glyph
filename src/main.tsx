import { createRoot } from "react-dom/client";
import posthog from "posthog-js";
import { PostHogProvider, PostHogErrorBoundary } from "posthog-js/react";
import PocketBase, { type AuthRecord } from "pocketbase";
import type { TypedPocketBase } from "@/lib/pb-types.ts";
import { CustomProvider } from "rsuite";
import { BrowserRouter, Routes, Route, Navigate } from "react-router";
import { Suspense, lazy, useEffect, useRef, useState } from "react";

import { configureStorage } from "@/lib/storage.ts";
import { GlobalState } from "@/lib/GlobalState.ts";

import "@szhsin/react-menu/dist/core.css";
import "@szhsin/react-menu/dist/index.css";
import "@szhsin/react-menu/dist/transitions/zoom.css";
import "rsuite/dist/rsuite-no-reset.css";
import "./css/rsuite-reset.css";

import "./css/App.css";
import CreateRouter from "./routes/custom/CreateRouter.tsx";
import GameRouter from "./routes/custom/GameRouter.tsx";
import NotFound from "./routes/404/NotFound.tsx";
import AppError from "./Components/AppError.tsx";
import HeartbeatProvider from "./Components/HeartbeatProvider.tsx";

const Index = lazy(() => import("./Index.tsx"));
const CustomPage = lazy(() => import("./routes/custom/CustomPage.tsx"));
const CrosswordApp = lazy(() => import("./routes/crossword/App.tsx"));
const Cascades = lazy(() => import("./routes/cascades/App.tsx"));
const ConnectionsApp = lazy(() => import("./routes/connections/App.tsx"));
const WordleApp = lazy(() => import("./routes/wordle/App.tsx"));
const StrandsApp = lazy(() => import("./routes/strands/App.tsx"));
const CrypticApp = lazy(() => import("./routes/cryptic/App.tsx"));
const BracketCityApp = lazy(() => import("./routes/brackets/App.tsx"));
const YearInReview = lazy(() => import("./routes/year-in-review/YearInReview.tsx"));

export const pb_url = location.origin;

export const pb = new PocketBase(pb_url) as TypedPocketBase;

if (import.meta.env.DEV) {
  // @ts-ignore
  window.pb = pb;
}

if (import.meta.env.VITE_PUBLIC_POSTHOG_KEY && import.meta.env.VITE_PUBLIC_POSTHOG_HOST) {
  posthog.init(import.meta.env.VITE_PUBLIC_POSTHOG_KEY, {
    api_host: import.meta.env.VITE_PUBLIC_POSTHOG_HOST,
    defaults: "2025-05-24"
  });
}

configureStorage();

function Main() {
  const [user, setUser] = useState<AuthRecord | null>(pb.authStore.isValid ? pb.authStore.record : null);
  const userRefreshedRef = useRef(false);

  const globalState = {
    user,
    setUser
  };

  useEffect(() => {
    if (user && !userRefreshedRef.current) {
      pb.collection("users")
        .authRefresh()
        .then((newUser) => {
          console.log("Refreshed auth store");
          setUser(pb.authStore.record);
          userRefreshedRef.current = true;

          if (newUser) {
            posthog.identify(newUser.record.id, {
              username: newUser.record.username
            });
          }
        })
        .catch((err) => {
          if (err.status === 401) {
            console.log("Auth refresh failed, logging out");
            pb.authStore.clear();
            setUser(null);
          } else {
            console.log("Auth refresh temporarily failed");
            console.log(err);
          }
        });
    }
  }, [user]);

  return (
    <GlobalState.Provider value={globalState}>
      <BrowserRouter>
        <HeartbeatProvider>
          <Suspense fallback={null}>
            <Routes>
              <Route path="/" element={<Index />} />

              <Route path="/mini" element={<Navigate to="/mini/today" replace />} />
              <Route path="/mini/:date" element={<CrosswordApp type={"mini"} />} />
              <Route path="/daily" element={<Navigate to="/daily/today" replace />} />
              <Route path="/daily/:date" element={<CrosswordApp type={"daily"} />} />
              <Route path="/midi" element={<Navigate to="/midi/today" replace />} />
              <Route path="/midi/:date" element={<CrosswordApp type={"midi"} />} />

              <Route path="/cascades" element={<Cascades />} />

              <Route path="/custom" element={<CustomPage />} />
              <Route path="/custom/:id/edit" element={<CreateRouter />}></Route>
              <Route path="/custom/:id" element={<GameRouter />}></Route>

              <Route path="/connections" element={<Navigate to="/connections/today" replace />} />
              <Route path="/connections/:date" element={<ConnectionsApp />} />

              <Route path="/wordle" element={<Navigate to="/wordle/today" replace />} />
              <Route path="/wordle/:date" element={<WordleApp />} />

              <Route path="/strands" element={<Navigate to="/strands/today" replace />} />
              <Route path="/strands/:date" element={<StrandsApp />} />

              <Route path="/cryptic" element={<Navigate to="/cryptic/today" replace />} />
              <Route path="/cryptic/:date" element={<CrypticApp />} />

              <Route path="/brackets" element={<Navigate to="/brackets/today" replace />} />
              <Route path="/brackets/:date" element={<BracketCityApp />} />

              <Route path="/year-in-review" element={<YearInReview />} />

              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </HeartbeatProvider>
      </BrowserRouter>
    </GlobalState.Provider>
  );
}

createRoot(document.getElementById("root")!).render(
  <PostHogProvider client={posthog}>
    <PostHogErrorBoundary
      fallback={({ resetError }) => <AppError resetError={resetError} />}
      additionalProperties={(_error, errorInfo) => ({
        appErrorBoundary: true,
        reactComponentStack: errorInfo.componentStack
      })}
    >
      <CustomProvider>
        <Main />
      </CustomProvider>
    </PostHogErrorBoundary>
  </PostHogProvider>
);
