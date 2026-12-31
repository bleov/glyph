import events from "@/lib/events";
import { useEffect, useRef } from "react";
import { useLocation } from "react-router";

export default function HeartbeatProvider({ children }: { children: React.ReactNode }) {
  const location = useLocation();

  useEffect(() => {
    const interval = setInterval(() => {
      if (location.pathname !== "/" && document.hasFocus()) {
        events.capture("heartbeat", { path: location.pathname });
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [location.pathname]);

  return <>{children}</>;
}
