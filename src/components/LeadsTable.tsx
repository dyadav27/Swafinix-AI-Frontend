import React from 'react';
import { FiEye, FiDownload } from 'react-icons/fi';
import { Lead } from '@/types/index';
import { formatDate } from '@/utils/date';

import {
    Trash2,
} from "lucide-react";

interface LeadsTableProps {
    leads: Lead[];
    loading: boolean;
    openLeadModal: (lead: Lead) => void;
    sortConfig: { field: keyof Lead | null; direction: 'ascending' | 'descending' };
    setSortConfig: React.Dispatch<React.SetStateAction<{ field: keyof Lead | null; direction: 'ascending' | 'descending' }>>;
    currentPage: number;
    setCurrentPage: React.Dispatch<React.SetStateAction<number>>;
    onDeleteLead: (leadId: string) => void;
}

const LeadsTable: React.FC<LeadsTableProps> = ({
    leads,
    loading,
    openLeadModal,
    sortConfig,
    setSortConfig,
    currentPage,
    setCurrentPage,
    onDeleteLead,
}) => {
    const itemsPerPage = 10;
    const totalPages = Math.ceil(leads.length / itemsPerPage);
    const paginatedLeads = leads.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    const sortLeads = (field: keyof Lead) => {
        const direction = sortConfig.field === field && sortConfig.direction === 'ascending' ? 'descending' : 'ascending';
        setSortConfig({ field, direction });
        leads.sort((a, b) => {
            if (field === 'date') {
                return direction === 'ascending'
                    ? new Date(a[field]).getTime() - new Date(b[field]).getTime()
                    : new Date(b[field]).getTime() - new Date(a[field]).getTime();
            }
            return direction === 'ascending'
                ? String(a[field]).localeCompare(String(b[field]))
                : String(b[field]).localeCompare(String(a[field]));
        });
    };

    const downloadCSV = (leadsToDownload: Lead[]) => {
        if (!leadsToDownload.length) return;
        const headers = Object.keys(leadsToDownload[0]);
        const csvRows = [
            headers.join(','), // header row
            ...leadsToDownload.map(lead =>
                headers.map(field => {
                    const val = (lead as any)[field];
                    if (typeof val === 'string') {
                        return `"${val.replace(/"/g, '""')}"`;
                    }
                    return val;
                }).join(',')
            )
        ];
        const csvString = csvRows.join('\n');
        const blob = new Blob([csvString], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = 'leads.csv';
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <section className="bg-white rounded-xl shadow-md p-6 mb-8">
            <button
                className="mb-4 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-400"
                onClick={() => downloadCSV(leads)}
                aria-label="Download all leads as CSV"
            >
                Download All Leads CSV
            </button>

            <div className="max-h-[300px] overflow-y-auto">
                <table className="w-full text-left text-gray-800 border-collapse table-fixed" role="grid" aria-label="Leads table">
                    <colgroup>
                        <col className="w-[18%] md:w-[18%]" />
                        <col className="hidden md:table-cell md:w-[12%]" />
                        <col className="w-[10%] md:w-[10%]" />
                        <col className="w-[10%] md:w-[10%]" />
                        <col className="w-[15%] md:w-[15%]" />
                        <col className="w-[8%] md:w-[8%]" />
                        <col className="w-[8%] md:w-[8%]" />
                        <col className="w-[8%] md:w-[8%]" />
                        <col className="w-[11%] md:w-[11%]" />
                    </colgroup>
                    <thead className="sticky top-0 bg-gray-50 z-10">
                        <tr role="row">
                            <th
                                role="columnheader"
                                className="p-3 border-b cursor-pointer"
                                onClick={() => sortLeads('name')}
                                aria-sort={sortConfig.field === 'name' ? sortConfig.direction : 'none'}
                            >
                                Lead Info {sortConfig.field === 'name' && (sortConfig.direction === 'ascending' ? '↑' : '↓')}
                            </th>
                            <th role="columnheader" className="p-3 border-b hidden md:table-cell">
                                Location
                            </th>
                            <th
                                role="columnheader"
                                className="p-3 border-b cursor-pointer"
                                onClick={() => sortLeads('budget')}
                                aria-sort={sortConfig.field === 'budget' ? sortConfig.direction : 'none'}
                            >
                                Budget {sortConfig.field === 'budget' && (sortConfig.direction === 'ascending' ? '↑' : '↓')}
                            </th>
                            <th
                                role="columnheader"
                                className="p-3 border-b cursor-pointer"
                                onClick={() => sortLeads('score')}
                                aria-sort={sortConfig.field === 'score' ? sortConfig.direction : 'none'}
                            >
                                Lead Score {sortConfig.field === 'score' && (sortConfig.direction === 'ascending' ? '↑' : '↓')}
                            </th>
                            <th
                                role="columnheader"
                                className="p-3 border-b cursor-pointer"
                                onClick={() => sortLeads('date')}
                                aria-sort={sortConfig.field === 'date' ? sortConfig.direction : 'none'}
                            >
                                Date Created {sortConfig.field === 'date' && (sortConfig.direction === 'ascending' ? '↑' : '↓')}
                            </th>
                            <th role="columnheader" className="p-3 border-b">Status</th>
                            <th role="columnheader" className="p-3 border-b">Intent</th>
                            <th role="columnheader" className="p-3 border-b">City</th>
                            <th role="columnheader" className="p-3 border-b">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr role="row">
                                <td colSpan={9} className="p-4 text-center" role="cell">
                                    <div className="animate-pulse space-y-2">
                                        {Array(5)
                                            .fill(0)
                                            .map((_, i) => (
                                                <div key={i} className="h-8 bg-gray-200 rounded" />
                                            ))}
                                    </div>
                                </td>
                            </tr>
                        ) : paginatedLeads.length === 0 ? (
                            <tr role="row">
                                <td colSpan={9} className="p-4 text-center text-gray-500" role="cell">
                                    <svg
                                        className="mx-auto h-12 w-12 text-gray-400"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                        aria-hidden="true"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth="2"
                                            d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                                        />
                                    </svg>
                                    <p>No leads found. Try creating a new lead or adjusting your filters!</p>
                                </td>
                            </tr>
                        ) : (
                            paginatedLeads.map((lead) => (
                                <tr key={lead._id} className="text-sm hover:bg-[#eaf3fd] transition-colors" role="row">
                                    <td className="p-3 border-b" role="cell">
                                        <div className="font-semibold">{lead.name}</div>
                                        <div className="text-gray-500">{lead.email}</div>
                                        {lead.voiceSummary && <span className="text-xs text-teal-700">Voice · {lead.allowFollowUp ? "Email requested" : "No follow-up"}</span>}
                                    </td>
                                    <td className="p-3 border-b hidden md:table-cell" role="cell">
                                        {lead.location}
                                    </td>
                                    <td className="p-3 border-b" role="cell">
                                        {lead.budget}
                                    </td>
                                    <td className="p-3 border-b" role="cell">
                                        <span
                                            className={`px-2 py-1 rounded text-xs font-semibold ${lead.score === 'Hot'
                                                ? 'bg-red-100 text-red-700'
                                                : lead.score === 'Warm'
                                                    ? 'bg-yellow-100 text-yellow-700'
                                                    : 'bg-indigo-100 text-indigo-700'
                                                }`}
                                        >
                                            {lead.score}
                                        </span>
                                    </td>
                                    <td className="p-3 border-b" role="cell">
                                        {formatDate(lead.date)}
                                    </td>
                                    <td className="p-3 border-b" role="cell">
                                        <span
                                            className={`px-2 py-1 rounded text-xs font-semibold ${lead.status === 'Pending'
                                                ? 'bg-gray-100 text-gray-700'
                                                : lead.status === 'Contacted'
                                                    ? 'bg-green-100 text-green-700'
                                                    : 'bg-blue-100 text-blue-700'
                                                }`}
                                        >
                                            {lead.status}
                                        </span>
                                    </td>
                                    <td className="p-3 border-b" role="cell">
                                        {lead.intent}
                                    </td>
                                    <td className="p-3 border-b" role="cell">
                                        {lead.city}
                                    </td>
                                    <td className="p-6 border-b flex gap-3" role="cell">
                                        <button
                                            className="hover:text-[#9EC9FC] focus:ring-2 focus:ring-[#BFDBFE] focus:outline-none"
                                            aria-label={`View details for ${lead.name}`}
                                            onClick={() => openLeadModal(lead)}
                                        >
                                            <FiEye size={18} />
                                        </button>
                                        <button
                                            className="hover:text-[#9EC9FC] focus:ring-2 focus:ring-[#BFDBFE] focus:outline-none"
                                            aria-label={`Download ${lead.name} lead data`}
                                            onClick={() => downloadCSV([lead])}
                                        >
                                            <FiDownload size={18} />
                                        </button>
                                        <button
                                            className="hover:text-red-600 focus:ring-2 focus:ring-red-400 focus:outline-none"
                                            aria-label={`Delete ${lead.name}`}
                                            onClick={() => {
                                                if (window.confirm(`Are you sure you want to delete lead ${lead.name}?`)) {
                                                    onDeleteLead(lead._id);
                                                }
                                            }}
                                        >
                                            <Trash2 className='h-4' />
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
            <div className="flex justify-between items-center mt-4">
                <button
                    className="bg-[#BFDBFE] text-[#252525] px-4 py-2 rounded disabled:bg-gray-300 focus:ring-2 hover:ring-[#9EC9FC] focus:outline-none"
                    onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    aria-label="Previous page"
                >
                    Previous
                </button>
                <span aria-live="polite">
                    Page {currentPage} of {totalPages}
                </span>
                <button
                    className="bg-[#BFDBFE] text-[#252525] px-4 py-2 rounded disabled:bg-gray-300 focus:ring-2 hover:ring-[#9EC9FC] focus:outline-none"
                    onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    aria-label="Next page"
                >
                    Next
                </button>
            </div>
        </section>
    );
};

export default LeadsTable;
