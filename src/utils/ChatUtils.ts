export interface Message {
    id: string;
    content: string;
    isUser: boolean;
}

export function convertConversationToMessages(conversation: Array<{ role: string; content: string }>): Message[] {
    return conversation
        .filter(msg => msg.role !== 'system')
        .map((msg, index) => ({
            id: `${msg.role}-${index}`,
            content: msg.content,
            isUser: msg.role === 'user',
        }));
}
