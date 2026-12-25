import React from 'react';

interface Stats {
    total: number;
    hot: number;
    warm: number;
    cold: number;
    // Add percentage changes for each category (optional)
    totalChange?: number;
    hotChange?: number;
    warmChange?: number;
    coldChange?: number;
}

interface StatsCardsProps {
    stats: Stats;
}

const StatCard: React.FC<{
    title: string;
    value: number;
    description: string;
    change?: number;
}> = ({ title, value, description, change }) => {
    const isPositive = (change ?? 0) >= 0;
    return (
        <div className="p-6 rounded-lg shadow-sm flex flex-col items-start gap-1 bg-[#FeFeFe] hover:bg-blue-50 transition-colors duration-200">
            <div className="flex items-center gap-3">
                <h3 className="text-sm font-medium text-gray-600">{title}</h3>
                {change !== undefined && (
                    <span
                        className={`text-xs font-semibold px-2 py-0.5 rounded-md ${isPositive
                            ? 'bg-teal-100 text-teal-700'
                            : 'bg-rose-100 text-rose-700'
                            } flex items-center`}
                        style={{ minWidth: 48, justifyContent: 'center' }}
                    >
                        {isPositive ? (
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                className="h-3 w-3 mr-1"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth={2}
                            >
                                <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
                            </svg>
                        ) : (
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                className="h-3 w-3 mr-1"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth={2}
                            >
                                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                            </svg>
                        )}
                        {Math.abs(change).toFixed(2)}%
                    </span>
                )}
            </div>
            <p className="text-3xl font-semibold text-gray-900">{value}</p>
            <p className="text-xs text-gray-400 max-w-xs">{description}</p>
        </div>
    );
};

const StatsCards: React.FC<StatsCardsProps> = ({ stats }) => {
    return (
        <section className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 p-4 rounded-lg">
            <StatCard
                title="Total Leads"
                value={stats.total}
                description="Overall leads from all sources"
                change={stats.totalChange ?? -1.97}
            />
            <StatCard
                title="Hot Leads"
                value={stats.hot}
                description="Highly interested leads"
                change={stats.hotChange ?? 1.97}
            />
            <StatCard
                title="Warm Leads"
                value={stats.warm}
                description="Leads needing nurturing"
                change={stats.warmChange ?? -1.97}
            />
            <StatCard
                title="Cold Leads"
                value={stats.cold}
                description="Leads for long-term follow-up"
                change={stats.coldChange ?? 1.97}
            />
        </section>
    );
};

export default StatsCards;
