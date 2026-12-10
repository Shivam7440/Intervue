const BLOCKED_DOMAINS = new Set([
    "test.com",
    "example.com",
    "example.org",
    "example.net",
    "localhost",
    "invalid",
]);

export const validateEmail = (email) => {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!regex.test(email)) return false;
    const domain = email.split("@")[1]?.trim().toLowerCase();
    return Boolean(domain) && !BLOCKED_DOMAINS.has(domain);
};

export const getInitials = (title) => {
    if(!title) return "";

    const words = title.split(" ");
    let initials = "";

    for(let i = 0 ; i<Math.min(words.length, 2); i++){
        initials += words[i][0];
    }

    return initials.toUpperCase();
};