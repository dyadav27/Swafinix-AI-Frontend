import { API_BASE } from "@/lib/apiBase";
import React, { useState, useEffect, useRef } from 'react';
import { Lead } from '@/types/index';
import { formatDate } from '@/utils/date';

interface LeadDetailModalProps {
    lead: Lead | null;
    onClose: () => void;
}

const LeadDetailModal: React.FC<LeadDetailModalProps> = ({ lead, onClose }) => {
    const modalRef = useRef<HTMLDivElement>(null);
    const [isEditing, setIsEditing] = useState(false);
    const [editedLead, setEditedLead] = useState<Lead | null>(lead);

    useEffect(() => {
        setEditedLead(lead); // reset editedLead when lead changes
    }, [lead]);

    useEffect(() => {
        if (modalRef.current) {
            modalRef.current.focus();
        }
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [onClose]);

    const exportLead = () => {
        if (!lead) return;
        const csvContent = [
            ['Name', 'Email', 'Phone', 'Location', 'Budget', 'Score', 'Status', 'Intent', 'City', 'Date'],
            [
                lead.name,
                lead.email,
                lead.phone,
                lead.location,
                lead.budget,
                lead.score,
                lead.status,
                lead.intent,
                lead.city,
                formatDate(lead.date),
            ],
        ]
            .map((row) => row.join(','))
            .join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${lead.name}_lead.csv`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const updateLead = async () => {
        if (!editedLead) return;
        try {
            const res = await fetch(API_BASE + `/api/lead/${editedLead._id}`, {
                method: 'PUT',
                headers: { Authorization: "Bearer " + localStorage.getItem("token"), 'Content-Type': 'application/json' },
                body: JSON.stringify(editedLead),
            });
            if (res.ok) {
                alert('Lead updated successfully');
                setIsEditing(false);
                onClose();
            } else {
                alert('Failed to update lead');
            }
        } catch (err: any) {
            alert('Error: ' + err.message);
        }
    };

    if (!lead) return null;

    const inputClass =
        'border border-gray-300 rounded px-3 py-2 w-full text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-400';

    const buttonBaseClass =
        'px-4 py-2 rounded text-sm font-medium focus:outline-none focus:ring-2';

    return (
        <div
            ref={modalRef}
            tabIndex={-1}
            className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50"
            role="dialog"
            aria-modal="true"
            aria-labelledby="lead-modal-title"
        >
            <div className="bg-white rounded-lg p-6 w-full max-w-lg shadow-lg">
                <h2 id="lead-modal-title" className="text-xl font-semibold mb-6 text-gray-900">
                    Lead Details
                </h2>
                {isEditing ? (
                    <div className="space-y-4">
                        <input
                            className={inputClass}
                            value={editedLead?.name || ''}
                            onChange={(e) => setEditedLead((prev) => (prev ? { ...prev, name: e.target.value } : null))}
                            placeholder="Name"
                            aria-label="Lead name"
                        />
                        <input
                            className={inputClass}
                            value={editedLead?.email || ''}
                            onChange={(e) => setEditedLead((prev) => (prev ? { ...prev, email: e.target.value } : null))}
                            placeholder="Email"
                            aria-label="Lead email"
                        />
                        <input
                            className={inputClass}
                            value={editedLead?.phone || ''}
                            onChange={(e) => setEditedLead((prev) => (prev ? { ...prev, phone: e.target.value } : null))}
                            placeholder="Phone"
                            aria-label="Lead phone"
                        />
                        <input
                            className={inputClass}
                            value={editedLead?.location || ''}
                            onChange={(e) => setEditedLead((prev) => (prev ? { ...prev, location: e.target.value } : null))}
                            placeholder="Location"
                            aria-label="Lead location"
                        />
                        <input
                            className={inputClass}
                            value={editedLead?.budget || ''}
                            onChange={(e) => setEditedLead((prev) => (prev ? { ...prev, budget: e.target.value } : null))}
                            aria-label="Lead budget"
                        />
                        <select
                            className={inputClass}
                            value={editedLead?.score || 'Warm'}
                            onChange={(e) =>
                                setEditedLead((prev) => (prev ? { ...prev, score: e.target.value as 'Hot' | 'Warm' | 'Cold' } : null))
                            }
                            aria-label="Lead score"
                        >
                            <option value="Hot">Hot</option>
                            <option value="Warm">Warm</option>
                            <option value="Cold">Cold</option>
                        </select>
                        <select
                            className={inputClass}
                            value={editedLead?.status || 'Pending'}
                            onChange={(e) =>
                                setEditedLead((prev) =>
                                    prev ? { ...prev, status: e.target.value as 'Pending' | 'Contacted' | 'Follow-up' } : null
                                )
                            }
                            disabled={lead.allowFollowUp === false}
                            aria-label="Lead status"
                        >
                            {lead.allowFollowUp === false && <option value="No follow-up">No follow-up</option>}
                            <option value="Pending">Pending</option>
                            <option value="Contacted">Contacted</option>
                            <option value="Follow-up">Follow-up</option>
                        </select>
                        <select
                            className={inputClass}
                            value={editedLead?.intent || ''}
                            onChange={(e) => setEditedLead((prev) => (prev ? { ...prev, intent: e.target.value } : null))}
                            aria-label="Lead intent"
                        >
                            <option value="">Select Intent</option>
                            {['Buy', 'Sell', 'Rent'].map((intent) => (
                                <option key={intent} value={intent}>
                                    {intent}
                                </option>
                            ))}
                        </select>
                        <input
                            className={inputClass}
                            value={editedLead?.city || ''}
                            onChange={(e) => setEditedLead((prev) => (prev ? { ...prev, city: e.target.value } : null))}
                            aria-label="Lead city"
                        />
                        <div className="mt-6 flex justify-end gap-3">
                            <button
                                className={`${buttonBaseClass} bg-gray-200 text-gray-800 hover:bg-gray-300 focus:ring-gray-300`}
                                onClick={() => setIsEditing(false)}
                                aria-label="Cancel editing"
                            >
                                Cancel
                            </button>
                            <button
                                className={`${buttonBaseClass} bg-blue-200 text-blue-900 hover:bg-blue-300 focus:ring-blue-300`}
                                onClick={updateLead}
                                aria-label="Save changes"
                                style={{ backgroundColor: '#BFDBFE' }}
                            >
                                Save
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="space-y-3 text-gray-800">
                        {lead.voiceSummary && <section className="rounded-xl bg-teal-50 p-3">
                            <strong>Customer-reviewed call summary</strong>
                            <p>{lead.voiceSummary}</p>
                            <strong>{lead.allowFollowUp ? "Email follow-up requested" : "Do not contact"}</strong>
                            <p className="text-xs mt-2">Hot requires follow-up, a budget and a timeline within three months. Warm means follow-up or a budget and timeline. Other enquiries are Cold.</p>
                        </section>}
                        <p>
                            <strong>Name:</strong> {lead.name}
                        </p>
                        <p>
                            <strong>Email:</strong> {lead.email}
                        </p>
                        <p>
                            <strong>Phone:</strong> {lead.phone}
                        </p>
                        <p>
                            <strong>Location:</strong> {lead.location}
                        </p>
                        <p>
                            <strong>Budget:</strong> {lead.budget}
                        </p>
                        <p>
                            <strong>Score:</strong> {lead.score}
                        </p>
                        <p>
                            <strong>Status:</strong> {lead.status}
                        </p>
                        <p>
                            <strong>Intent:</strong> {lead.intent}
                        </p>
                        <p>
                            <strong>City:</strong> {lead.city}
                        </p>
                        <p>
                            <strong>Date Created:</strong> {formatDate(lead.date)}
                        </p>
                        <p>
                            <strong>Conversation Transcript:</strong>{' '}
                            <span className="text-gray-500 italic">{(lead as any).transcript || 'No transcript available.'}</span>
                        </p>
                        <div className="mt-6 flex justify-end gap-3">
                            <div className="mt-6 flex justify-end gap-3">
                                <button
                                    className={`${buttonBaseClass} bg-gray-300 text-gray-800 hover:bg-gray-400 focus:ring-gray-400`}
                                    onClick={exportLead}
                                    aria-label={`Export lead data for ${lead.name} as CSV`}
                                >
                                    Export as CSV
                                </button>
                                <button
                                    className={`${buttonBaseClass} text-blue-900 hover:bg-blue-300 focus:ring-blue-300`}
                                    onClick={() => setIsEditing(true)}
                                    aria-label={`Edit lead ${lead.name}`}
                                    style={{ backgroundColor: '#BFDBFE' }}
                                >
                                    Edit Lead
                                </button>
                                <button
                                    className={`${buttonBaseClass} bg-gray-300 text-gray-800 hover:bg-gray-400 focus:ring-gray-400`}
                                    onClick={onClose}
                                    aria-label="Close modal"
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default LeadDetailModal;
