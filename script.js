/* ilysm club config */

const CLUB_ID = "group-3a126cf2f8fe15b2aeaf247905df1e56";

const API_BASE = "https://api.chess.com/pub";

const CLUB_API = `${API_BASE}/club/${CLUB_ID}`;
const MEMBERS_API = `${CLUB_API}/members`;


/* dom helpers */

const $ = (selector) => document.querySelector(selector);


/* api helper */

async function fetchJSON(url) {
    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`);
    }

    return response.json();
}


/* club profile */

async function loadClub() {
    try {
        const club = await fetchJSON(CLUB_API);

        const clubIcon = $("#clubIcon");
        const memberCount = $("#memberCount");
        const clubAge = $("#clubAge");

        /* set club icon */

        if (club.icon) {
            clubIcon.src = club.icon;
        }

        /* set member count */

        if (typeof club.members_count === "number") {
            memberCount.textContent =
                club.members_count.toLocaleString();
        }

        /* set club age */

        if (club.created) {
            clubAge.textContent = getClubAge(club.created);
        }

    } catch (error) {
        console.error("could not load club:", error);

        $("#memberCount").textContent = "—";
        $("#clubAge").textContent = "—";
    }
}


/* club age */

function getClubAge(timestamp) {
    const created = new Date(timestamp * 1000);
    const now = new Date();

    let years = now.getFullYear() - created.getFullYear();
    let months = now.getMonth() - created.getMonth();

    if (now.getDate() < created.getDate()) {
        months--;
    }

    if (months < 0) {
        years--;
        months += 12;
    }

    if (years > 0 && months > 0) {
        return `${years}y ${months}m`;
    }

    if (years > 0) {
        return `${years}y`;
    }

    if (months > 0) {
        return `${months}m`;
    }

    return "new";
}


/* get club members */

async function loadMembers() {
    try {
        const data = await fetchJSON(MEMBERS_API);

        const members = [
            ...(data.weekly || []),
            ...(data.monthly || []),
            ...(data.all_time || [])
        ];

        /* remove duplicates */

        const uniqueMembers = [
            ...new Map(
                members.map(member => [
                    member.username.toLowerCase(),
                    member
                ])
            ).values()
        ];

        /* newest first */

        uniqueMembers.sort(
            (a, b) => b.joined - a.joined
        );

        /* save for randomizer */

        window.ilysmMembers = uniqueMembers;

        /* show newest three */

        await renderNewestMembers(
            uniqueMembers.slice(0, 3)
        );

        /* choose initial random member */

        if (uniqueMembers.length > 0) {
            showRandomMember(uniqueMembers);
        }

    } catch (error) {
        console.error("could not load members:", error);

        renderMemberError();
    }
}


/* player profile */

async function getPlayer(username) {
    try {
        return await fetchJSON(
            `${API_BASE}/player/${encodeURIComponent(username)}`
        );
    } catch (error) {
        console.error(
            `could not load player ${username}:`,
            error
        );

        return {
            username,
            url: `https://www.chess.com/member/${encodeURIComponent(username)}`,
            avatar: ""
        };
    }
}


/* newest members */

async function renderNewestMembers(members) {
    const container = $("#newestMembers");

    if (!container) {
        return;
    }

    container.innerHTML = "";

    /* load one profile at a time */

    for (const member of members) {

        const profile = await getPlayer(
            member.username
        );

        const article = document.createElement("article");

        article.className = "member";

        const avatar = document.createElement("img");

        avatar.className = "member-avatar";
        avatar.alt = `${member.username} avatar`;
        avatar.src = profile.avatar || getFallbackAvatar();

        const info = document.createElement("div");

        info.className = "member-info";

        const name = document.createElement("p");

        name.className = "member-name";
        name.textContent = profile.username || member.username;

        const time = document.createElement("p");

        time.className = "member-time";
        time.textContent = formatJoined(member.joined);

        info.appendChild(name);
        info.appendChild(time);

        article.appendChild(avatar);
        article.appendChild(info);

        container.appendChild(article);
    }
}


/* random member */

async function showRandomMember(members) {
    if (!members || members.length === 0) {
        return;
    }

    const randomIndex =
        Math.floor(Math.random() * members.length);

    const member = members[randomIndex];

    const nameElement = $("#randomMemberName");
    const avatarElement = $("#randomMemberAvatar");
    const profileElement = $("#randomMemberProfile");

    if (!nameElement) {
        return;
    }

    nameElement.textContent = "loading…";

    const profile = await getPlayer(
        member.username
    );

    nameElement.textContent =
        profile.username || member.username;

    if (avatarElement) {
        avatarElement.src =
            profile.avatar || getFallbackAvatar();

        avatarElement.alt =
            `${profile.username || member.username} avatar`;
    }

    if (profileElement) {
        profileElement.href =
            profile.url ||
            `https://www.chess.com/member/${encodeURIComponent(
                member.username
            )}`;
    }
}


/* random button */

function setupRandomizer() {
    const button = $("#randomMemberButton");

    if (!button) {
        return;
    }

    button.addEventListener("click", () => {

        const members = window.ilysmMembers || [];

        if (members.length === 0) {
            return;
        }

        button.disabled = true;

        showRandomMember(members)
            .finally(() => {
                button.disabled = false;
            });
    });
}


/* joined time */

function formatJoined(timestamp) {
    if (!timestamp) {
        return "member";
    }

    const joined = new Date(timestamp * 1000);
    const now = new Date();

    const difference =
        Math.max(
            0,
            now.getTime() - joined.getTime()
        );

    const minutes =
        Math.floor(difference / 60000);

    const hours =
        Math.floor(minutes / 60);

    const days =
        Math.floor(hours / 24);

    if (days > 0) {
        return `${days}d ago`;
    }

    if (hours > 0) {
        return `${hours}h ago`;
    }

    if (minutes > 0) {
        return `${minutes}m ago`;
    }

    return "just now";
}


/* fallback avatar */

function getFallbackAvatar() {
    return "data:image/svg+xml;charset=UTF-8," +
        encodeURIComponent(`
            <svg
                xmlns="http://www.w3.org/2000/svg"
                width="200"
                height="200"
                viewBox="0 0 200 200"
            >
                <rect
                    width="200"
                    height="200"
                    fill="#182337"
                />

                <circle
                    cx="100"
                    cy="78"
                    r="38"
                    fill="#65748c"
                />

                <path
                    d="M35 190
                       C40 140 65 120 100 120
                       C135 120 160 140 165 190Z"
                    fill="#65748c"
                />

                <circle
                    cx="100"
                    cy="100"
                    r="88"
                    fill="none"
                    stroke="#55e3eb"
                    stroke-width="5"
                    opacity=".35"
                />
            </svg>
        `);
}


/* member loading error */

function renderMemberError() {
    const container = $("#newestMembers");

    if (!container) {
        return;
    }

    container.innerHTML = `
        <article class="member">
            <div class="member-info">
                <p class="member-name">
                    members unavailable
                </p>

                <p class="member-time">
                    try again later
                </p>
            </div>
        </article>
    `;
}


/* start */

async function init() {
    setupRandomizer();

    await Promise.all([
        loadClub(),
        loadMembers()
    ]);
}

init();