import "./App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { MainLayout } from "./layouts/MainLayout";
import { Dashboard } from "./pages/Dashboard";
import { FanCurveEditor } from "./pages/FanCurvePage";
import SlashPage from "./pages/SlashPage";
import AuraPage from "./pages/AuraPage";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<MainLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="fans" element={<FanCurveEditor />} />
          <Route path="slash" element={<SlashPage />} />
          <Route path="aura" element={<AuraPage />} />
          <Route path="settings" element={<div className="p-6">Settings Page (Coming Soon)</div>} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
