import { BrowserRouter, Routes, Route } from "react-router-dom";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import VerifyEmail from "./pages/VerifyEmail";
import Dashboard from "./pages/Dashboard";
import CodingInterview from "./pages/CodingInterview";
import BehavioralInterview from "./pages/BehavioralInterview";
import History from "./pages/History";
import Profile from "./pages/Profile";
import InterviewMode from "./pages/InterviewMode";
import CompanyInterview from "./pages/CompanyInterview";
import DSAInterview from "./pages/DSAInterview";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/coding" element={<CodingInterview />} />
        <Route path="/behavioral" element={<BehavioralInterview />} />
        <Route path="/company-interview" element={<CompanyInterview />} />
        <Route path="/dsa-interview" element={<DSAInterview />} />
        <Route path="/history" element={<History />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/interview" element={<InterviewMode />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;