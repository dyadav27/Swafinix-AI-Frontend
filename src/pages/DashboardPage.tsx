import {signOut} from "@/lib/history";
import { API_BASE } from "@/lib/apiBase";
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { FiPlus, FiFilter, FiSettings } from 'react-icons/fi';
import Filters from '@/components/Filters';
import StatsCards from '@/components/StatsCard';
import LeadsTable from '@/components/LeadsTable';
import LeadDetailModal from '@/components/LeadDetailModel';
import NewLeadModal from '@/components/NewLeadmodel';
import { Lead, Filters as FilterType } from '@/types/index';
import { useNavigate } from 'react-router-dom';

const authHeaders = () => ({ Authorization: "Bearer " + localStorage.getItem("token") });
const Dashboard: React.FC = () => {
    const [filters, setFilters] = useState<FilterType>({ intent: '', budget: '', city: '', search: '' });
    const [leads, setLeads] = useState<Lead[]>([]);
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
    const [isNewLeadModalOpen, setIsNewLeadModalOpen] = useState<boolean>(false);
    const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
    const [sortConfig, setSortConfig] = useState<{ field: keyof Lead | null; direction: 'ascending' | 'descending' }>({ field: null, direction: 'ascending' });
    const [currentPage, setCurrentPage] = useState<number>(1);
    const [newLead, setNewLead] = useState<Lead>({
        _id: '',
        name: '',
        email: '',
        phone: '',
        location: '',
        budget: '',
        score: 'Cold',
        status: 'Pending',
        intent: '',
        city: '',
        date: '',
    });

    const handleDeleteLead = async (leadId: string) => {
        if (!leadId) return;
        try {
            const res = await fetch(API_BASE + `/api/lead/${leadId}`, { method: 'DELETE', headers: authHeaders() });
            if (res.ok) {
                // refresh lead list after deletion
                fetchLeads();
                alert('Lead deleted successfully');
            } else {
                alert('Failed to delete lead');
            }
        } catch (err) {
            alert('Error deleting lead: ' + (err as Error).message);
        }
    };

    const fetchLeads = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const queryParams = new URLSearchParams();
            if (filters.intent) queryParams.append('intent', filters.intent);
            if (filters.budget) queryParams.append('budget', filters.budget);
            if (filters.city) queryParams.append('city', filters.city);
            const res = await fetch(API_BASE + `/api/lead?${queryParams.toString()}`, { headers: authHeaders() });
            if (res.status === 401 || res.status === 403) throw new Error('Sign in with an administrator account to view leads.');
            if (!res.ok) throw new Error('Failed to fetch leads');
            const data: Lead[] = await res.json();
            setLeads(data);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [filters]);

    useEffect(() => {
        fetchLeads();
    }, [fetchLeads]);

    const submitNewLead = useCallback(async () => {
        const requiredFields = ['name', 'email', 'intent', 'city'] as const;
        for (const field of requiredFields) {
            if (!newLead[field]) {
                alert(`Please fill required field: ${field.charAt(0).toUpperCase() + field.slice(1)}`);
                return;
            }
        }

        try {
            const { _id, phone, ...rest } = newLead;
            const leadToSubmit = {
                ...rest,
                date: newLead.date || new Date().toISOString(),
                ...(phone ? { phone } : {}), // include phone only if non-empty
            };



            const res = await fetch(API_BASE + '/api/lead', {
                method: 'POST',
                headers: { ...authHeaders(), 'Content-Type': 'application/json' },
                body: JSON.stringify(leadToSubmit),
            });

            if (res.ok) {
                alert('Lead added successfully');
                setNewLead({
                    _id: '',
                    name: '',
                    email: '',
                    phone: '',
                    location: '',
                    budget: '',
                    score: 'Cold',
                    status: 'Pending',
                    intent: '',
                    city: '',
                    date: '',
                });
                fetchLeads();
                setIsNewLeadModalOpen(false);
            } else {
                const errorData = await res.json().catch(() => null);
                alert(`Failed to add lead${errorData?.message ? `: ${errorData.message}` : ''}`);
            }
        } catch (err: any) {
            alert('Error: ' + err.message);
        }
    }, [newLead, fetchLeads]);


    const onFilterChange = useCallback((field: string, value: string | null) => {
        if (field === 'reset') {
            setFilters({ intent: '', budget: '', city: '', search: '' });
        } else {
            setFilters((prev) => ({ ...prev, [field]: value }));
        }
        setCurrentPage(1);
    }, []);
    const stats = useMemo(() => ({
        total: leads.length,
        hot: leads.filter((l) => l.score === 'Hot').length,
        warm: leads.filter((l) => l.score === 'Warm').length,
        cold: leads.filter((l) => l.score === 'Cold').length,
    }), [leads]);

    const filteredLeads = useMemo(() => {
        return leads.filter(
            (lead) =>
                lead.name.toLowerCase().includes(filters.search.toLowerCase()) ||
                lead.email.toLowerCase().includes(filters.search.toLowerCase())
        );
    }, [leads, filters.search]);

    const openLeadModal = (lead: Lead) => {
        setSelectedLead(lead);
        setIsModalOpen(true);
    };
    const navigate = useNavigate();

    return (
        <div className="min-h-screen p-6 pt-4 bg-grid">
            <header className="bg-white text-[#252525] px-6 py-3 rounded-full shadow-sm border border-gray-200 grid grid-cols-3 items-center text-center">
                {/* Left side: Logo */}
                <div className="flex">
                    <h1 className="text-lg font-bold tracking-wide">Swafinix</h1>
                </div>

                {/* Center: Title */}
                <h1 className="text-lg font-bold tracking-wide truncate whitespace-nowrap">
                    Lead Qualification Dashboard
                </h1>

                {/* Right side: Buttons */}
                <div className="flex justify-end space-x-4">
                    <button
                        className="bg-black text-white px-5 py-2 rounded-full text-sm font-medium hover:bg-gray-800 transition-colors duration-200"
                        onClick={() => setIsNewLeadModalOpen(true)}
                    >
                        New Lead
                    </button>

                    <button
                        className="bg-transparent border border-gray-300 text-gray-600 px-4 py-2 rounded-full text-sm font-medium hover:bg-gray-100 transition-colors duration-200"
                        onClick={() => {
                            signOut(localStorage);
                            navigate('/');
                        }}
                        aria-label="Logout"
                    >
                        Logout
                    </button>
                </div>
            </header>


            {error && (
                <div className="bg-red-100 text-red-700 p-4 rounded mb-4" role="alert">
                    {error}. Please try again later.
                </div>
            )}

            <StatsCards stats={stats} />
            <Filters
                filters={filters}
                onFilterChange={onFilterChange}
                onApply={fetchLeads}
                loading={loading}
            />
            <LeadsTable
                leads={filteredLeads}
                loading={loading}
                openLeadModal={openLeadModal}
                sortConfig={sortConfig}
                setSortConfig={setSortConfig}
                currentPage={currentPage}
                setCurrentPage={setCurrentPage}
                onDeleteLead={handleDeleteLead} // <-- add this prop
            />

            {isModalOpen && <LeadDetailModal lead={selectedLead} onClose={() => { setIsModalOpen(false); fetchLeads(); }} />}
            {isNewLeadModalOpen && (
                <NewLeadModal
                    newLead={newLead}
                    setNewLead={setNewLead}
                    onSubmit={submitNewLead}
                    onClose={() => setIsNewLeadModalOpen(false)}
                />
            )}
        </div>
    );
};

export default Dashboard;