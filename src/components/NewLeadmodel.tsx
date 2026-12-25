import React from 'react';
import { Lead } from '@/types/index';

interface NewLeadModalProps {
    newLead: Lead;
    setNewLead: React.Dispatch<React.SetStateAction<Lead>>;
    onSubmit: () => void;
    onClose: () => void;
}

const intents = ['Buy', 'Sell', 'Rent'];
const budgetRanges = ['Under $250K', '$250K - $500K', '$500K - $1M', 'Above $1M'];
const cities = ['Miami', 'New York', 'San Francisco', 'Los Angeles', 'Chicago'];

const NewLeadModal: React.FC<NewLeadModalProps> = ({ newLead, setNewLead, onSubmit, onClose }) => {
    const handleChange = (field: keyof Lead, value: string) => {
        setNewLead((prev) => ({ ...prev, [field]: value }));
    };

    const inputClass =
        'border border-gray-300 rounded px-3 py-2 w-full text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-400';

    const buttonBaseClass =
        'px-4 py-2 rounded text-sm font-medium focus:outline-none focus:ring-2';

    return (
        <div
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-lead-modal-title"
        >
            <div className="bg-white rounded-lg p-6 w-full max-w-lg shadow-lg">
                <h2 id="new-lead-modal-title" className="text-xl font-bold mb-4 text-gray-900">
                    Add New Lead
                </h2>
                <div className="space-y-2">
                    <input
                        className={inputClass}
                        placeholder="Name"
                        value={newLead.name}
                        onChange={(e) => handleChange('name', e.target.value)}
                        aria-label="Lead name"
                        required
                    />
                    <input
                        className={inputClass}
                        placeholder="Email"
                        value={newLead.email}
                        onChange={(e) => handleChange('email', e.target.value)}
                        aria-label="Lead email"
                        required
                    />
                    <input
                        className={inputClass}
                        placeholder="Location"
                        value={newLead.location}
                        onChange={(e) => handleChange('location', e.target.value)}
                        aria-label="Lead location"
                    />
                    <select
                        className={inputClass}
                        value={newLead.budget}
                        onChange={(e) => handleChange('budget', e.target.value)}
                        aria-label="Lead budget"
                    >
                        <option value="">Select Budget</option>
                        {budgetRanges.map((range) => (
                            <option key={range} value={range}>
                                {range}
                            </option>
                        ))}
                    </select>
                    <select
                        className={inputClass}
                        value={newLead.score}
                        onChange={(e) => handleChange('score', e.target.value)}
                        aria-label="Lead score"
                    >
                        <option value="Hot">Hot</option>
                        <option value="Warm">Warm</option>
                        <option value="Cold">Cold</option>
                    </select>
                    <select
                        className={inputClass}
                        value={newLead.status}
                        onChange={(e) => handleChange('status', e.target.value)}
                        aria-label="Lead status"
                    >
                        <option value="Pending">Pending</option>
                        <option value="Contacted">Contacted</option>
                        <option value="Follow-up">Follow-up</option>
                    </select>
                    <select
                        className={inputClass}
                        value={newLead.intent}
                        onChange={(e) => handleChange('intent', e.target.value)}
                        aria-label="Lead intent"
                        required
                    >
                        <option value="">Select Intent</option>
                        {intents.map((intent) => (
                            <option key={intent} value={intent}>
                                {intent}
                            </option>
                        ))}
                    </select>
                    <select
                        className={inputClass}
                        value={newLead.city}
                        onChange={(e) => handleChange('city', e.target.value)}
                        aria-label="Lead city"
                        required
                    >
                        <option value="">Select City</option>
                        {cities.map((city) => (
                            <option key={city} value={city}>
                                {city}
                            </option>
                        ))}
                    </select>
                </div>
                <div className="mt-4 flex justify-end gap-2">
                    <button
                        className={`${buttonBaseClass} bg-gray-200 text-gray-800 hover:bg-gray-300 focus:ring-gray-300`}
                        onClick={onClose}
                        aria-label="Cancel adding lead"
                    >
                        Cancel
                    </button>
                    <button
                        className={`${buttonBaseClass} text-blue-900 hover:bg-blue-300 focus:ring-blue-300`}
                        onClick={onSubmit}
                        aria-label="Add new lead"
                        style={{ backgroundColor: '#BFDBFE' }}
                    >
                        Add Lead
                    </button>
                </div>
            </div>
        </div>
    );
};

export default NewLeadModal;
