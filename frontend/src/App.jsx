import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import ProfileAssessmentPage from './pages/ProfileAssessmentPage';
import CareerGuidancePage from './pages/CareerGuidancePage';
import SkillGapPage from './pages/SkillGapPage';
import RoadmapPage from './pages/RoadmapPage';
import PlacementPrepPage from './pages/PlacementPrepPage';
import MockInterviewPage from './pages/MockInterviewPage';
import ResumeMatchPage from './pages/ResumeMatchPage';
import AdminCohortPage from './pages/AdminCohortPage';
import AdminStudentsPage from './pages/AdminStudentsPage';
import AdminQuestionBankPage from './pages/AdminQuestionBankPage';

function RoleHomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace />;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Student-only routes */}
            <Route element={<ProtectedRoute allowedRoles={['student']} />}>
              <Route element={<Layout />}>
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/profile" element={<ProfileAssessmentPage />} />
                <Route path="/career-guidance" element={<CareerGuidancePage />} />
                <Route path="/skill-gap" element={<SkillGapPage />} />
                <Route path="/roadmap" element={<RoadmapPage />} />
                <Route path="/placement-prep" element={<PlacementPrepPage />} />
                <Route path="/mock-interview" element={<MockInterviewPage />} />
                <Route path="/resume-match" element={<ResumeMatchPage />} />
              </Route>
            </Route>

            {/* Admin / T&P Coordinator-only routes */}
            <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
              <Route element={<Layout />}>
                <Route path="/admin" element={<AdminCohortPage />} />
                <Route path="/admin/cohort" element={<Navigate to="/admin" replace />} />
                <Route path="/admin/students" element={<AdminStudentsPage />} />
                <Route path="/admin/questions" element={<AdminQuestionBankPage />} />
              </Route>
            </Route>

            <Route path="*" element={<RoleHomeRedirect />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
