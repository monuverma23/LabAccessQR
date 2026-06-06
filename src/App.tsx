/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Trophy, 
  Calendar, 
  MapPin, 
  Send, 
  Menu, 
  X, 
  GraduationCap, 
  Users, 
  Award,
  ChevronRight,
  Instagram,
  Twitter,
  Facebook,
  Mail,
  Phone,
  CheckCircle2,
  Rocket
} from 'lucide-react';
import { SportsEvent, ContactFormData, PlayerRegistration } from './types';
import { submitContactForm, fetchSportsEvents, registerPlayer } from './lib/firestoreService';

const fallbackSportsEvents: SportsEvent[] = [
  { id: '1', title: 'Inter-College Football Championship', date: 'Oct 15, 2026', location: 'Main Stadium', type: 'Tournament' },
  { id: '2', title: 'Annual Athletics Meet', date: 'Nov 02, 2026', location: 'Sports Complex', type: 'Tournament' },
  { id: '3', title: 'Varsity Basketball vs. Red Rocks', date: 'Oct 20, 2026', location: 'Indoor Arena', type: 'Match' },
  { id: '4', title: 'Cricket Friendly Match', date: 'Oct 25, 2026', location: 'Cricket Grounds', type: 'Match' },
];

export default function App() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isRegModalOpen, setIsRegModalOpen] = useState(false);
  const [events, setEvents] = useState<SportsEvent[]>(fallbackSportsEvents);
  
  // Contact Form State
  const [formData, setFormData] = useState<ContactFormData>({
    fullName: '',
    email: '',
    subject: '',
    message: ''
  });
  
  // Registration Form State
  const [regData, setRegData] = useState<PlayerRegistration>({
    fullName: '',
    email: '',
    sport: '',
    experience: 'Beginner'
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRegSubmitting, setIsRegSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showRegSuccess, setShowRegSuccess] = useState(false);

  useEffect(() => {
    const loadEvents = async () => {
      try {
        const data = await fetchSportsEvents();
        if (data.length > 0) setEvents(data);
      } catch (e) {
        console.error("Failed to fetch sports events, using fallbacks.");
      }
    };
    loadEvents();
  }, []);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await submitContactForm(formData);
      setShowSuccess(true);
      setFormData({ fullName: '', email: '', subject: '', message: '' });
      setTimeout(() => setShowSuccess(false), 5000);
    } catch (error: any) {
      const msg = error instanceof Error ? error.message : "Failed to send message.";
      alert(msg.includes('Firebase is not configured') 
        ? "Warning: Firebase is not yet fully configured in AI Studio. Your message could not be sent." 
        : msg);
    } finally {
      setIsSubmitting(false);
    }
  }, [formData]);

  const handleRegistration = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setIsRegSubmitting(true);
    try {
      await registerPlayer(regData);
      setShowRegSuccess(true);
      setRegData({ fullName: '', email: '', sport: '', experience: 'Beginner' });
      setTimeout(() => {
        setShowRegSuccess(false);
        setIsRegModalOpen(false);
      }, 3000);
    } catch (error: any) {
      const msg = error instanceof Error ? error.message : "Registration failed.";
      alert(msg.includes('Firebase is not configured') 
        ? "Warning: Firebase is not yet fully configured in AI Studio. Registration is temporarily unavailable." 
        : msg);
    } finally {
      setIsRegSubmitting(false);
    }
  }, [regData]);

  return (
    <div className="min-h-screen bg-brand-bg p-4 md:p-8">
      <div className="max-w-[1240px] mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 auto-rows-min">
          
          {/* Brand & Header Section */}
          <div className="md:col-span-4 bento-card bg-brand-primary text-white flex flex-col justify-center min-h-[160px]">
            <div className="flex items-center gap-3 mb-2">
              <GraduationCap className="w-8 h-8 text-orange-400" />
              <h1 className="text-2xl font-black tracking-tight leading-none uppercase">IET New Delhi</h1>
          </div>

          {/* Hero Section */}
          <div className="md:col-span-8 md:row-span-3 bento-card relative overflow-hidden flex flex-col justify-center min-h-[400px]">
            <div className="relative z-10 p-4">
              <span className="bg-brand-accent text-white px-3 py-1 rounded-full text-xs font-bold uppercase mb-6 inline-block tracking-tighter">Live Updates</span>
              <h2 className="text-4xl md:text-6xl font-black text-slate-800 leading-[1.1] mb-6 tracking-tighter">
                Excellence in <br/>Athletics 2026
              </h2>
              <p className="text-slate-500 max-w-md text-lg leading-relaxed mb-10">
                Join our championship-winning community. IET New Delhi builds leaders through engineering excellence, discipline, and elite competition.
              </p>
              <div className="flex flex-wrap gap-4">
                <button 
                  onClick={() => setIsRegModalOpen(true)}
                  className="btn-primary flex items-center gap-2 group"
                >
                  Register Now <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform"/>
                </button>
                <button className="btn-secondary">View Rankings</button>
              </div>
            </div>
            {/* Abstract Background SVG */}
            <div className="absolute right-0 bottom-0 opacity-[0.03] transform translate-x-1/4 translate-y-1/4 pointer-events-none">
              <Trophy className="w-[500px] h-[500px]" />
            </div>
          </div>

          {/* Sports Events List */}
          <div className="md:col-span-4 md:row-span-3 bento-card flex flex-col h-full">
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-xl font-black flex items-center gap-3">
                <span className="w-2.5 h-7 bg-brand-accent rounded-full"></span> 
                Upcoming
              </h3>
              <Calendar className="w-5 h-5 text-slate-400" />
            </div>
            
            <div className="space-y-4 flex-1 overflow-y-auto pr-2 custom-scrollbar">
              {events.map((event) => (
                <motion.div 
                  key={event.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-indigo-200 transition-all"
                >
                  <div className="flex justify-between items-start mb-2">
                    <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md ${
                      event.type === 'Tournament' ? 'bg-orange-100 text-orange-600' : 'bg-indigo-100 text-indigo-600'
                    }`}>
                      {event.type}
                    </span>
                    <span className="text-[10px] font-bold text-slate-400">{event.date}</span>
                  </div>
                  <h4 className="font-bold text-slate-800 mb-2 group-hover:text-indigo-600 transition-colors">{event.title}</h4>
                  <div className="flex items-center gap-2 text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                    <MapPin className="w-3 h-3" /> {event.location}
                  </div>
                </motion.div>
              ))}
            </div>
            
            <button className="mt-8 text-xs font-black uppercase text-indigo-600 tracking-widest flex items-center gap-2 group self-start hover:gap-3 transition-all">
              View Student Portal <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Contact Section */}
          <div className="md:col-span-5 md:row-span-2 bento-card bg-indigo-50 border-indigo-100">
            <h3 className="text-xl font-black text-indigo-900 mb-6 flex items-center gap-2">
              <Mail className="w-5 h-5" /> Direct Inquiry
            </h3>
            <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3 pb-2">
              <input 
                required
                type="text" 
                placeholder="Full Name" 
                className="col-span-1 p-3.5 rounded-xl border border-indigo-200 bg-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                value={formData.fullName}
                onChange={(e) => setFormData({...formData, fullName: e.target.value})}
              />
              <input 
                required
                type="email" 
                placeholder="Email" 
                className="col-span-1 p-3.5 rounded-xl border border-indigo-200 bg-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
              />
              <textarea 
                required
                placeholder="How can we help?" 
                className="col-span-2 p-3.5 rounded-xl border border-indigo-200 bg-white text-sm h-24 resize-none focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                value={formData.message}
                onChange={(e) => setFormData({...formData, message: e.target.value})}
              ></textarea>
              <button 
                disabled={isSubmitting || showSuccess}
                className={`col-span-2 py-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all ${
                  showSuccess ? 'bg-green-600 text-white' : 'bg-brand-primary text-white hover:bg-opacity-95'
                }`}
              >
                {isSubmitting ? 'Processing...' : showSuccess ? <>Message Sent <CheckCircle2 className="w-5 h-5"/></> : <>Send Message <Send className="w-4 h-4"/></>}
              </button>
            </form>
          </div>

          {/* Stats Section */}
          <div className="md:col-span-4 md:row-span-2 bento-card bg-brand-dark text-white flex flex-col justify-between">
            <div className="flex justify-between items-start mb-8">
              <span className="text-slate-400 text-[10px] font-black uppercase tracking-[0.2em]">Campus Metrics</span>
              <Users className="w-5 h-5 text-indigo-400" />
            </div>
            <div className="grid grid-cols-2 gap-6">
              <div>
                <p className="text-4xl font-black mb-1">12k+</p>
                <p className="text-[10px] uppercase text-slate-500 font-bold tracking-widest">Global Alumni</p>
              </div>
              <div>
                <p className="text-4xl font-black mb-1">48</p>
                <p className="text-[10px] uppercase text-slate-500 font-bold tracking-widest">Active Clubs</p>
              </div>
            </div>
            <div className="pt-6 border-t border-slate-800 mt-6 md:mt-0">
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <p className="text-[10px] font-bold text-slate-400 tracking-[0.1em]">SYSTEM STATUS: STABLE</p>
              </div>
            </div>
          </div>

          {/* Small Info Card */}
          <div className="md:col-span-3 md:row-span-2 bento-card bg-orange-100 border-orange-200 flex flex-col justify-center items-center text-center group">
            <p className="text-orange-900 font-black text-lg leading-tight mb-4">Admissions <br/>Open '27</p>
            <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center mb-6 shadow-sm group-hover:scale-110 transition-transform">
              <GraduationCap className="text-orange-600 w-7 h-7" />
            </div>
            <button className="text-[10px] font-black uppercase text-orange-700 tracking-widest border-b-2 border-orange-300 pb-0.5 hover:text-orange-900 transition-colors">
              Request Brochure
            </button>
          </div>

          {/* Minimal Footer Row */}
          <div className="md:col-span-12 flex flex-col md:flex-row justify-between items-center py-8 px-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">
            <div className="flex items-center gap-4 mb-4 md:mb-0">
              <a href="#" className="hover:text-slate-600 transition-colors">Privacy Policy</a>
              <span>/</span>
              <a href="#" className="hover:text-slate-600 transition-colors">Accessibility</a>
            </div>
            <p>© 2026 IET New Delhi x AI Studio</p>
            <div className="flex gap-6 mt-4 md:mt-0">
              <Twitter className="w-4 h-4 cursor-pointer hover:text-indigo-500" />
              <Instagram className="w-4 h-4 cursor-pointer hover:text-indigo-500" />
            </div>
          </div>

        </div>
      </div>

      {/* Registration Modal */}
      <AnimatePresence>
        {isRegModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsRegModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-[2.5rem] shadow-2xl p-8 md:p-10 overflow-hidden"
            >
              <button 
                onClick={() => setIsRegModalOpen(false)}
                className="absolute top-6 right-6 p-2 bg-slate-100 rounded-full hover:bg-slate-200 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="mb-8">
                <div className="w-12 h-12 bg-indigo-100 rounded-2xl flex items-center justify-center mb-4">
                  <Rocket className="text-indigo-600 w-6 h-6" />
                </div>
                <h3 className="text-2xl font-black text-slate-800 tracking-tight">Athlete Registration</h3>
                <p className="text-slate-500 text-sm">Join the IET New Delhi sports legacy.</p>
              </div>

              <form onSubmit={handleRegistration} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Full Name</label>
                  <input 
                    required
                    type="text" 
                    className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-medium"
                    placeholder="Enter full name"
                    value={regData.fullName}
                    onChange={(e) => setRegData({...regData, fullName: e.target.value})}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Email Address</label>
                  <input 
                    required
                    type="email" 
                    className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-medium"
                    placeholder="name@ietnewdelhi.edu"
                    value={regData.email}
                    onChange={(e) => setRegData({...regData, email: e.target.value})}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Target Sport</label>
                    <select 
                      required
                      className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-medium appearance-none"
                      value={regData.sport}
                      onChange={(e) => setRegData({...regData, sport: e.target.value})}
                    >
                      <option value="">Select...</option>
                      <option value="Football">Football</option>
                      <option value="Basketball">Basketball</option>
                      <option value="Cricket">Cricket</option>
                      <option value="Athletics">Athletics</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Experience</label>
                    <select 
                      className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-medium appearance-none"
                      value={regData.experience}
                      onChange={(e) => setRegData({...regData, experience: e.target.value})}
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                  </div>
                </div>

                <button 
                  disabled={isRegSubmitting || showRegSuccess}
                  className={`w-full py-5 rounded-2xl font-black uppercase tracking-widest text-xs flex items-center justify-center gap-3 transition-all ${
                    showRegSuccess ? 'bg-green-600 text-white' : 'bg-indigo-600 text-white hover:bg-indigo-700'
                  }`}
                >
                  {isRegSubmitting ? 'Registering...' : showRegSuccess ? <>Successfully Registered <CheckCircle2 className="w-5 h-5"/></> : <>Submit Registration</>}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
