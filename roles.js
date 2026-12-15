// Read the signed-in player's role from public.user_roles.
// The query always uses the Supabase Auth user id.

const ROLE_RANK = ["owner", "admin", "moderator", "player"];

function normalizeRoles(rows) {
    const roles = [];

    (rows || []).forEach(row => {
        const role = String(row.role || "").trim().toLowerCase();

        if (role && !roles.includes(role)) {
            roles.push(role);
        }
    });

    return roles;
}

// Pick the strongest role. Unknown roles still count as a role.
export function highestRole(roles) {
    let best = null;

    (roles || []).forEach(role => {
        const rank = ROLE_RANK.indexOf(role);

        if (!best) {
            best = role;
            return;
        }

        const bestRank = ROLE_RANK.indexOf(best);

        if (rank !== -1 && (bestRank === -1 || rank < bestRank)) {
            best = role;
        }
    });

    return best;
}

// Owner keeps full access, and admin counts as admin.
export function isAdmin(roles) {
    return (roles || []).some(role => role === "admin" || role === "owner");
}

export async function loadMyRoles(client) {
    const { data, error } = await client.auth.getSession();
    const user = data.session?.user ?? null;

    if (!user) {
        return { userId: null, roles: [], role: null };
    }

    const { data: rows, error: roleError } = await client
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id);

    if (roleError) throw roleError;

    const roles = normalizeRoles(rows);

    return { userId: user.id, roles, role: highestRole(roles) };
}

// Update role text and any admin-only element on the page.
export function applyRoleUI(roles) {
    const role = highestRole(roles);
    const admin = isAdmin(roles);

    document.querySelectorAll("[data-role]").forEach(el => {
        el.textContent = (role || "player").toUpperCase();
    });

    document.querySelectorAll("[data-admin-only]").forEach(el => {
        el.hidden = !admin;
    });

    return { role: role || "player", admin };
}
