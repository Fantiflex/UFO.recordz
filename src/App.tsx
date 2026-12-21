import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Navbar from "./components/layout/Navbar";
import Footer from "./components/layout/Footer";

import Hero from "./components/sections/Hero";
import WhoWeAre from "./components/sections/WhoWeAre";
import Releases from "./components/sections/Releases";
import TrustedBy from "./components/sections/TrustedBy";
import PlayedWithUs from "./components/sections/PlayedWithUs";
import FAQ from "./components/sections/FAQ";

import LabelPage from "./pages/LabelPage";
import ValeursPage from "./pages/ValeursPage";
import LegalPage from "./pages/LegalPage";
import EventsPage from "./pages/EventsPage";
import ContactPage from "./pages/ContactPage";
import ArtistPage from "./pages/ArtistPage";
import SoundSystemPage from "./pages/SoundSystemPage";
import EventDetailPage from "./pages/EventDetailPage";
import BilletterieSolidairePage from "./pages/BilletterieSolidairePage";

import GoogleAnalytics from "./components/analytics/GoogleAnalytics";

function HomePage() {
  return (
    <>
      <Hero />
      <TrustedBy />
      <WhoWeAre />
      <PlayedWithUs />
      <Releases />
      <FAQ />      
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <GoogleAnalytics />
      <div className="min-h-screen bg-black text-white">
        <Navbar />

        <Routes>
          <Route path="/" element={<HomePage />} />

          <Route path="/mentions-legales" element={<LegalPage />} />

          <Route path="/ufo-recordz" element={<Navigate to="/" replace />} />

          <Route path="/events" element={<EventsPage />} />
          <Route path="/events/:slug" element={<EventDetailPage />} />

          <Route path="/label" element={<LabelPage />} />

          <Route path="/valeurs" element={<ValeursPage />} />

          <Route path="/contact" element={<ContactPage />} />
          <Route path="/artists/:slug" element={<ArtistPage />} />
          <Route path="/soundsystem" element={<SoundSystemPage />} />
          <Route path="/billetterie-solidaire" element={<BilletterieSolidairePage />}
          />

        </Routes>

        <Footer />
      </div>
    </BrowserRouter>
  );
}