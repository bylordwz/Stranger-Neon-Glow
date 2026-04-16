import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import { I18nProvider } from "@/contexts/I18nContext";
import NotFound from "@/pages/not-found";

import Landing from "@/pages/Landing";
import AppLayout from "@/pages/AppLayout";
import ChatRoom from "@/pages/ChatRoom";
import AdminPage from "@/pages/AdminPage";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false },
  },
});

function Router() {
  return (
    <Switch>
      <Route path="/" component={Landing} />
      <Route path="/app" component={AppLayout} />
      <Route path="/chat/:roomId" component={ChatRoom} />
      <Route path="/adminpnl" component={AdminPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
        <I18nProvider>
          <AuthProvider>
            <TooltipProvider>
              {/* Desktop outer shell */}
              <div className="fixed inset-0 bg-[#050507] overflow-hidden" aria-hidden="true">
                <div
                  className="absolute inset-0 opacity-[0.025]"
                  style={{
                    backgroundImage:
                      "linear-gradient(rgba(0,212,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(0,212,255,0.5) 1px, transparent 1px)",
                    backgroundSize: "40px 40px",
                  }}
                />
              </div>

              {/* Mobile-first phone frame */}
              <div className="relative z-10 flex items-center justify-center w-full h-full min-h-dvh">
                <div
                  className="relative w-full h-dvh max-w-[430px] overflow-hidden flex flex-col"
                  style={{
                    boxShadow:
                      "0 0 0 1px rgba(255,255,255,0.05), 0 32px 80px rgba(0,0,0,0.9), 0 0 60px rgba(0,212,255,0.03)",
                  }}
                >
                  <Router />
                </div>
              </div>

              <Toaster />
            </TooltipProvider>
          </AuthProvider>
        </I18nProvider>
      </WouterRouter>
    </QueryClientProvider>
  );
}

export default App;
