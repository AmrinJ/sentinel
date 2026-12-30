import { useState } from "react";
import AlertQueue from "./pages/AlertQueue";
import AlertDetail from "./pages/AlertDetail";
import SidebarNavigation from "./components/SidebarNavigation";
import Dashboard from "./pages/Dashboard";
import CaseManagement from "./pages/CaseManagement";
import Settings from "./pages/Settings";

function App() {
  const [activePage, setActivePage] = useState("Alert Queue");
  const [selectedAlertId, setSelectedAlertId] = useState("");
  const [selectedCaseId, setSelectedCaseId] = useState("");

  const handleViewAlert = (alertId: string) => {
    setSelectedAlertId(alertId);
    setActivePage("Alert Detail");
  };

  const handleBackToQueue = () => {
    setActivePage("Alert Queue");
  };

  const handleNavigateToCases = (caseId?: string) => {
    setSelectedCaseId(caseId || "");
    setActivePage("Cases");
  };

  const renderPage = () => {
    switch (activePage) {
      case "Dashboard":
        return (
          <Dashboard
            onNavigateToQueue={() => setActivePage("Alert Queue")}
            onViewAlert={handleViewAlert}
          />
        );

      case "Alert Queue":
        return <AlertQueue onViewAlert={handleViewAlert} />;

      case "Alert Detail":
        return (
          <AlertDetail
            key={selectedAlertId}
            alertId={selectedAlertId}
            onBack={handleBackToQueue}
            onNavigateToCases={handleNavigateToCases}
          />
        );

      case "Cases":
        return (
          <CaseManagement
            key={selectedCaseId || "list"}
            initialCaseId={selectedCaseId}
            onViewAlert={handleViewAlert}
          />
        );

      case "Settings":
        return <Settings />;

      default:
        return <AlertQueue onViewAlert={handleViewAlert} />;
    }
  };

  return (
    <div className="app-layout">
      <SidebarNavigation
        activePage={activePage === "Alert Detail" ? "Alert Queue" : activePage}
        onNavigate={(page) => {
          if (page === "Cases") setSelectedCaseId("");
          setActivePage(page);
        }}
      />

      <main className="main-content">{renderPage()}</main>
    </div>
  );
}

export default App;
