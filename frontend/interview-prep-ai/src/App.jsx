import React, { Suspense, lazy } from 'react'
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { Toaster } from "react-hot-toast";

import LandingPage from "./pages/LandingPage";
import UserProvider from './context/userContext';

const Dashboard = lazy(() => import("./pages/Home/Dashboard"));
const InterviewPrep = lazy(() => import("./pages/InterviewPrep/InterviewPrep"));
const ContactUs = lazy(() => import("./pages/ContactUs"));

const App = () => {
  return (
    <UserProvider>
    <div>
      <Router>
        <Suspense fallback={<div className="min-h-screen bg-white" />}>
          <Routes>
            {/* Default Route */}
            <Route path="/" element={<LandingPage />} />

            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/interview-prep/:sessionId" element={<InterviewPrep />} />
            <Route path="/contact" element={<ContactUs />} />

          </Routes>
        </Suspense>
      </Router>

      <Toaster
        toastOptions={{
          className:"",
          style: {
            fontSize: "13px",
          },
        }} 
      />
    </div>
    </UserProvider>
  );
};

export default App
