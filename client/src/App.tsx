import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import DashboardLayout from "./components/DashboardLayout";
import LoginPage from "./pages/LoginPage";
import Landing from "./pages/Landing";
import Dashboard from "./pages/Dashboard";
import SipAccounts from "./pages/SipAccounts";
import RegistrationStatus from "./pages/RegistrationStatus";
import RecordingManagement from "./pages/RecordingManagement";
import NetworkTunnel from "./pages/NetworkTunnel";
import SystemLogs from "./pages/SystemLogs";
import DeviceCockpit from "./pages/DeviceCockpit";
import H323Management from "./pages/H323Management";
import H323Dashboard from "./pages/H323Dashboard";
import H323Terminals from "./pages/H323Terminals";
import H323CallTrace from "./pages/H323CallTrace";
import AlertCenter from "@/pages/AlertCenter";
import CallRecords from "@/pages/CallRecords";
import RecorderDashboard from "@/pages/RecorderDashboard";
import DiagnosticCenter from "@/pages/DiagnosticCenter";

// Dashboard pages wrapped in DashboardLayout
function DashboardRouter() {
  return (
    <DashboardLayout>
      <Switch>
        <Route path="/dashboard" component={Dashboard} />
        <Route path="/dashboard/accounts" component={SipAccounts} />
        <Route path="/dashboard/h323" component={H323Management} />
        <Route path="/dashboard/registration" component={RegistrationStatus} />
        <Route path="/dashboard/recording" component={RecordingManagement} />
        <Route path="/dashboard/network" component={NetworkTunnel} />
        <Route path="/dashboard/cockpit" component={DeviceCockpit} />
        <Route path="/dashboard/alerts" component={AlertCenter} />
        <Route path="/dashboard/calls" component={CallRecords} />
        <Route path="/dashboard/recorder" component={RecorderDashboard} />
        <Route path="/dashboard/logs" component={SystemLogs} />
        <Route path="/dashboard/diagnostic" component={DiagnosticCenter} />
        <Route component={NotFound} />
      </Switch>
    </DashboardLayout>
  );
}

function Router() {
  return (
    <Switch>
      {/* Root: formal login page */}
      <Route path="/" component={LoginPage} />
      {/* /about: product introduction / landing page */}
      <Route path="/about" component={Landing} />
      {/* All dashboard routes */}
      <Route path="/dashboard/:rest*" component={DashboardRouter} />
      <Route path="/dashboard" component={DashboardRouter} />
      {/* H.323 full-screen cyberpunk pages */}
      <Route path="/h323" component={H323Dashboard} />
      <Route path="/h323/terminals" component={H323Terminals} />
      <Route path="/h323/calls" component={H323CallTrace} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <Toaster
            theme="dark"
            toastOptions={{
              style: {
                background: 'oklch(0.10 0.025 240)',
                border: '1px solid oklch(0.65 0.22 220 / 0.3)',
                color: 'oklch(0.88 0.015 220)',
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: '0.8rem',
              }
            }}
          />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
