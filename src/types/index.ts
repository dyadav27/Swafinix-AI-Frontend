export interface Lead {
    _id: string;
    name: string;
    email: string;
    phone: string;
    voiceSummary?: string;
    allowFollowUp?: boolean;
    location: string;
    budget: string;
    score: 'Hot' | 'Warm' | 'Cold';
    status: 'Pending' | 'Contacted' | 'Follow-up' | 'No follow-up';
    intent: string;
    city: string;
    date: string;
}

export interface Filters {
    intent: string;
    budget: string;
    city: string;
    search: string;
}