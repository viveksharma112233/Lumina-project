import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  AlertCircle, CheckCircle, Clock, Search, 
  Trash2, ShieldAlert 
} from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import api from '../services/api';
import { useSocket } from '../context/SocketContext';
import { useSelector } from 'react-redux';

const Incidents = () => {
  const [incidents, setIncidents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  
  const socket = useSocket();
  const { userInfo } = useSelector((state) => state.auth);

  // --- FETCH INCIDENTS ---
  useEffect(() => {
    const fetchIncidents = async () => {
      try {
        // Passing token explicitly just in case your api instance doesn't have an interceptor yet
        const { data } = await api.get('/incidents', {
          headers: { Authorization: `Bearer ${userInfo.token}` }
        });
        setIncidents(data.incidents || data || []);
      } catch (error) {
        console.error('Failed to fetch incidents', error);
        toast.error('Failed to load incidents');
      } finally {
        setIsLoading(false);
      }
    };
    fetchIncidents();
  }, [userInfo.token]);

  // --- REAL-TIME SOCKET LISTENERS ---
  useEffect(() => {
    if (!socket) return;

    socket.on('new-incident', (incident) => {
      setIncidents((prev) => [incident, ...prev]);
      toast('New Critical Incident Logged!', { icon: '🚨' });
    });

    socket.on('incident-updated', (updatedIncident) => {
      setIncidents((prev) => 
        prev.map((inc) => inc._id === updatedIncident._id ? updatedIncident : inc)
      );
    });

    return () => {
      socket.off('new-incident');
      socket.off('incident-updated');
    };
  }, [socket]);

  // --- ACTION: UPDATE STATUS (All Roles) ---
  const updateIncidentStatus = async (id, newStatus) => {
    try {
      // Optimistic UI update for snappy feel
      setIncidents((prev) => 
        prev.map((inc) => inc._id === id ? { ...inc, status: newStatus } : inc)
      );

      await api.put(`/incidents/${id}`, { 
        status: newStatus,
        assignedTo: userInfo._id 
      }, {
        headers: { Authorization: `Bearer ${userInfo.token}` }
      });
      
      toast.success(`Incident marked as ${newStatus}`);
    } catch (error) {
      toast.error('Failed to update incident');
    }
  };

  // --- ACTION: DELETE (Admins Only) ---
  const deleteIncident = async (id) => {
    if (!window.confirm("Are you sure you want to permanently delete this incident?")) return;
    
    try {
      await api.delete(`/incidents/${id}`, {
        headers: { Authorization: `Bearer ${userInfo.token}` }
      });
      
      // Remove from UI
      setIncidents((prev) => prev.filter(inc => inc._id !== id));
      toast.success("Incident deleted successfully");
    } catch (error) {
      toast.error(error.response?.data?.message || "Not authorized to delete");
    }
  };

  // --- UI CONFIGURATION ---
  const severityColors = {
    critical: 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400 border-red-200 dark:border-red-500/30',
    high: 'bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-400 border-orange-200 dark:border-orange-500/30',
    medium: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-500/20 dark:text-yellow-400 border-yellow-200 dark:border-yellow-500/30',
    low: 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400 border-blue-200 dark:border-blue-500/30'
  };

  const statusIcons = {
    open: <AlertCircle className="w-4 h-4 text-red-500" />,
    acknowledged: <Clock className="w-4 h-4 text-yellow-500" />,
    resolved: <CheckCircle className="w-4 h-4 text-green-500" />
  };

  // --- FILTER & SEARCH LOGIC ---
  const filteredIncidents = incidents.filter(inc => {
    const title = inc.title || '';
    const matchesSearch = title.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || inc.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-500 p-6">
      <Toaster />
      
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-2">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Active Incidents</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Monitor and resolve system anomalies detected by Lumina ML.
          </p>
        </div>
        
        <div className="flex w-full sm:w-auto items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input 
              type="text"
              placeholder="Search incidents..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-lg focus:ring-2 focus:ring-blue-500 dark:text-white outline-none transition-all"
            />
          </div>
          <select 
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="py-2 pl-3 pr-8 text-sm bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-lg focus:ring-2 focus:ring-blue-500 dark:text-white appearance-none outline-none transition-all cursor-pointer"
          >
            <option value="all">All Status</option>
            <option value="open">Open</option>
            <option value="acknowledged">Acknowledged</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>
      </div>

      {/* Table Container */}
      <div className="bg-white dark:bg-dark-card rounded-2xl border border-gray-200 dark:border-dark-border shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-600 dark:text-gray-400">
            <thead className="text-xs uppercase bg-gray-50 dark:bg-gray-800/50 text-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-dark-border">
              <tr>
                <th className="px-6 py-4 font-semibold">Incident Details</th>
                <th className="px-6 py-4 font-semibold">Severity</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 font-semibold">Created</th>
                <th className="px-6 py-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-dark-border">
              <AnimatePresence>
                {isLoading ? (
                  <tr>
                    <td colSpan="5" className="px-6 py-8 text-center text-gray-500">
                      Loading incidents...
                    </td>
                  </tr>
                ) : filteredIncidents.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-6 py-12 text-center text-gray-500">
                      <ShieldAlert className="w-12 h-12 mx-auto mb-3 text-gray-400 opacity-50" />
                      <p className="text-base font-medium text-gray-600 dark:text-gray-300">No incidents found matching your criteria.</p>
                      <p className="text-sm mt-1">System is healthy!</p>
                    </td>
                  </tr>
                ) : (
                  filteredIncidents.map((incident) => (
                    <motion.tr 
                      key={incident._id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors group"
                    >
                      <td className="px-6 py-4">
                        <div className="font-semibold text-gray-900 dark:text-white">
                          {incident.title}
                        </div>
                        <div className="text-xs mt-1 text-gray-500 truncate max-w-xs">
                          {incident.description}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${severityColors[incident.severity] || severityColors.medium}`}>
                          {incident.severity.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 capitalize">
                          {statusIcons[incident.status]}
                          <span className={incident.status === 'resolved' ? 'text-green-600 dark:text-green-400 font-semibold' : 'font-medium'}>
                            {incident.status}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-xs font-medium">
                        {new Date(incident.createdAt).toLocaleString()}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                          {/* Visible to EVERYONE if status is open */}
                          {incident.status === 'open' && (
                            <button 
                              onClick={() => updateIncidentStatus(incident._id, 'acknowledged')}
                              className="px-3 py-1.5 text-xs font-bold text-yellow-700 bg-yellow-50 hover:bg-yellow-100 dark:bg-yellow-500/10 dark:text-yellow-400 dark:hover:bg-yellow-500/20 rounded-lg transition-colors"
                            >
                              Acknowledge
                            </button>
                          )}
                          
                          {/* Visible to EVERYONE if status is not resolved */}
                          {(incident.status === 'open' || incident.status === 'acknowledged') && (
                            <button 
                              onClick={() => updateIncidentStatus(incident._id, 'resolved')}
                              className="px-3 py-1.5 text-xs font-bold text-green-700 bg-green-50 hover:bg-green-100 dark:bg-green-500/10 dark:text-green-400 dark:hover:bg-green-500/20 rounded-lg transition-colors"
                            >
                              Resolve
                            </button>
                          )}
                          
                          {/* Archiving state for visual feedback */}
                          {incident.status === 'resolved' && (
                            <span className="px-3 py-1.5 text-xs font-medium text-gray-400 italic">Archived</span>
                          )}

                          {/* 👑 VISIBLE TO ADMINS ONLY */}
                          {userInfo?.role === 'admin' && (
                            <button 
                              onClick={() => deleteIncident(incident._id)} 
                              className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/20 rounded-lg transition-colors ml-2" 
                              title="Delete Incident (Admin Only)"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </motion.tr>
                  ))
                )}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Incidents;