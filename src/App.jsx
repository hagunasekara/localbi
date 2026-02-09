import { useState } from "react";
import "./App.css";
import DatasetList from "./pages/DatasetList";
import DatasetDetail from "./pages/DatasetDetail";
import { ToastProvider } from "./components/Toast";

function App() {
  const [currentView, setCurrentView] = useState("list");
  const [selectedDatasetId, setSelectedDatasetId] = useState(null);

  function handleSelectDataset(datasetId) {
    setSelectedDatasetId(datasetId);
    setCurrentView("detail");
  }

  function handleBackToList() {
    setCurrentView("list");
    setSelectedDatasetId(null);
  }

  return (
    <ToastProvider>
      <div className="app">
        <main className="main">
          {currentView === "list" ? (
            <DatasetList onSelectDataset={handleSelectDataset} />
          ) : (
            <DatasetDetail
              datasetId={selectedDatasetId}
              onBack={handleBackToList}
            />
          )}
        </main>
      </div>
    </ToastProvider>
  );
}

export default App;
