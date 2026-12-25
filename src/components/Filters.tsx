import React, { useState, useEffect } from 'react';
import { Filters as FilterType } from '@/types/index';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { SquareArrowDown, Blend } from 'lucide-react';

const intents = ['Buy', 'Sell', 'Rent'];
const budgetRanges = ['Under $250K', '$250K - $500K', '$500K - $1M', 'Above $1M'];
const cities = ['Miami', 'New York', 'San Francisco', 'Los Angeles', 'Chicago'];

interface FiltersProps {
    filters: FilterType;
    onFilterChange: (field: string, value: string | null) => void;
    onApply: (filters: FilterType) => void;
    loading: boolean;
}

const Filters: React.FC<FiltersProps> = ({ filters, onFilterChange, onApply, loading }) => {
    const [localFilters, setLocalFilters] = useState<FilterType>(filters);

    // Sync props.filters into localFilters when filters prop changes
    useEffect(() => {
        setLocalFilters(filters);
    }, [filters]);

    // Handle input/select changes locally
    const handleLocalChange = (field: keyof FilterType, value: string | null) => {
        setLocalFilters((prev) => ({
            ...prev,
            [field]: value,
        }));
    };

    // On apply, send the localFilters object and sync parent state
    const handleApplyClick = () => {
        onApply(localFilters);
        // Optionally, update parent state directly for immediate UI feedback
        Object.entries(localFilters).forEach(([key, value]) => {
            onFilterChange(key, value);
        });
    };

    // On clear, reset localFilters and notify parent
    const handleClearClick = () => {
        const clearedFilters = {
            search: '',
            intent: '',
            budget: '',
            city: '',
        } as FilterType;
        setLocalFilters(clearedFilters);
        onApply(clearedFilters); // Update parent with cleared filters
        onFilterChange('reset', null); // Notify parent of reset
    };

    const activeFilters = Object.entries(localFilters).filter(([key, value]) => value && key !== 'search');

    return (
        <>
            <section className="p-4 flex flex-wrap gap-4 items-center rounded-md ">
                <input
                    type="text"
                    className="border border-gray-300 rounded-md px-3 py-2 w-48 bg-white text-black placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#BFDBFE] focus:bg-[#BFDBFE] focus:text-black"
                    placeholder="Search by name or email"
                    value={localFilters.search || ''}
                    onChange={(e) => handleLocalChange('search', e.target.value)}
                    aria-label="Search leads"
                />
                <Select
                    value={localFilters.intent || ''}
                    onValueChange={(value) => handleLocalChange('intent', value)}
                >
                    <SelectTrigger
                        className="w-48 bg-white text-black border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#BFDBFE] focus:bg-[#BFDBFE] focus:text-black"
                        aria-label="Filter by intent"
                    >
                        <SelectValue placeholder="Select Intent" />
                    </SelectTrigger>
                    <SelectContent side="bottom" className="bg-white text-black border border-gray-300">
                        {intents.map((intent) => (
                            <SelectItem
                                key={intent}
                                value={intent}
                                className="focus:bg-[#BFDBFE] data-[state=checked]:bg-[#BFDBFE] data-[state=checked]:text-black"
                            >
                                {intent}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                <Select
                    value={localFilters.budget || ''}
                    onValueChange={(value) => handleLocalChange('budget', value)}
                >
                    <SelectTrigger
                        className="w-48 bg-white text-black border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#BFDBFE] focus:bg-[#BFDBFE] focus:text-black"
                        aria-label="Filter by budget"
                    >
                        <SelectValue placeholder="Select Budget Range" />
                    </SelectTrigger>
                    <SelectContent side="bottom" className="bg-white text-black border border-gray-300">
                        {budgetRanges.map((range) => (
                            <SelectItem
                                key={range}
                                value={range}
                                className="focus:bg-[#BFDBFE] data-[state=checked]:bg-[#BFDBFE] data-[state=checked]:text-black"
                            >
                                {range}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                <Select
                    value={localFilters.city || ''}
                    onValueChange={(value) => handleLocalChange('city', value)}
                >
                    <SelectTrigger
                        className="w-48 bg-white text-black border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#BFDBFE] focus:bg-[#BFDBFE] focus:text-black"
                        aria-label="Filter by city"
                    >
                        <SelectValue placeholder="Select City" />
                    </SelectTrigger>
                    <SelectContent side="bottom" className="bg-white text-black border border-gray-300">
                        {cities.map((city) => (
                            <SelectItem
                                key={city}
                                value={city}
                                className="focus:bg-[#BFDBFE] data-[state=checked]:bg-[#BFDBFE] data-[state=checked]:text-black"
                            >
                                {city}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                <div className="inline-flex rounded-full overflow-hidden border border-gray-300">
                    <button
                        className="flex items-center gap-2 text-black px-4 py-3 bg-white rounded-l-full hover:bg-[#eee]  transition-colors disabled:bg-gray-300 disabled:text-gray-600"
                        onClick={handleApplyClick}
                        disabled={loading}
                        aria-label="Apply filters"
                    >
                        <SquareArrowDown size={18} />
                    </button>
                    <button
                        className="flex items-center justify-center px-4 py-3 bg-white text-black rounded-r-full hover:bg-[#eee] transition-colors"
                        onClick={handleClearClick}
                        aria-label="Clear filters"
                    >
                        <Blend size={18} />
                    </button>
                </div>
            </section>

            {/* Filter tags area below filter bar */}
            <section className="min-h-[2rem] mb-6 flex flex-wrap gap-2 px-4">
                {activeFilters.length === 0 && (
                    <div className="bg-white border border-gray-300 text-black italic text-sm px-3 py-1 rounded-full flex items-center">
                        No filters
                    </div>
                )}
                {activeFilters.map(([key, value]) => (
                    <div
                        key={key}
                        className="bg-white border border-gray-300 text-black italic text-sm px-3 py-1 rounded-full flex items-center"
                    >
                        {key.charAt(0).toUpperCase() + key.slice(1)}: {value}
                        <button
                            className="ml-2 text-[#BFDBFE] hover:text-black font-bold"
                            onClick={() => handleLocalChange(key as keyof FilterType, '')}
                            aria-label={`Remove ${key} filter`}
                        >
                            ×
                        </button>
                    </div>
                ))}
            </section>
        </>
    );
};

export default Filters;