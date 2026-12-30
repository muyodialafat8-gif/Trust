
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function reply(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: cors });
  }

  if (req.method !== "POST") {
    return reply({ error: "Method not allowed" }, 405);
  }

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const anon = Deno.env.get("SUPABASE_ANON_KEY");
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!url || !anon || !service) {
      return reply({ error: "Server configuration incomplete." }, 500);
    }

    const authHeader = req.headers.get("Authorization") || "";

    if (!authHeader.startsWith("Bearer ")) {
      return reply({ error: "Please sign in." }, 401);
    }

    const jwt = authHeader.slice(7);

    const auth = createClient(url, anon);
    const admin = createClient(url, service);

    const { data: authData, error: authError } =
      await auth.auth.getUser(jwt);

    if (authError || !authData.user) {
      return reply({ error: "Your session is invalid. Sign in again." }, 401);
    }

    const user = authData.user;

    const { data: profile, error: profileError } = await admin
      .from("profiles")
      .select("id,full_name,username,role,is_active,created_at")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError || !profile) {
      return reply({ error: "Member profile not found." }, 403);
    }

    if (profile.is_active === false) {
      return reply({ error: "Your TRUST account is inactive." }, 403);
    }

    const body = await req.json();
    const action = String(body.action || "");

    const isAdmin =
      profile.role === "super_admin" || profile.role === "admin";

    const isSuperAdmin = profile.role === "super_admin";

    // MEMBER PROFILE
    if (action === "me") {
      return reply({ success: true, profile });
    }

    // MEMBER DASHBOARD
    if (action === "dashboard") {
      const { data: requests, error } = await admin
        .from("savings_requests")
        .select("id,amount,payment_method,status,created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(30);

      if (error) {
        return reply({ error: "Could not load savings requests." }, 500);
      }

      return reply({
        success: true,
        dashboard: {
          personal_balance: 0,
          group_balance: 0,
          open_loans: 0,
          loans: [],
          groups: [],
          transactions: [],
          savings_requests: requests || [],
          message: "Savings requests loaded. Account balances require verified ledger integration."
        }
      });
    }

    // SAVINGS DEPOSIT REQUEST
    if (action === "deposit_request") {
      const amount = Number(body.amount);
      const method = String(body.method || "").toLowerCase();

      if (!Number.isFinite(amount) || amount <= 0 || amount > 100000000) {
        return reply({ error: "Enter a valid deposit amount." }, 400);
      }

      if (!["mtn", "airtel"].includes(method)) {
        return reply({ error: "Choose MTN or Airtel." }, 400);
      }

      const { data, error } = await admin
        .from("savings_requests")
        .insert({
          user_id: user.id,
          amount,
          payment_method: method,
          status: "pending",
        })
        .select("id,amount,payment_method,status,created_at")
        .single();

      if (error) {
        return reply({ error: "Could not submit your deposit request." }, 500);
      }

      return reply({
        success: true,
        message: "Deposit request submitted for administrator review.",
        request: data
      });
    }

    // TRANSACTION HISTORY
    if (action === "transactions") {
      return reply({
        success: true,
        transactions: [],
        message: "Verified ledger integration is not yet enabled."
      });
    }

    // NOTIFICATIONS
    if (action === "notifications") {
      return reply({
        success: true,
        notifications: []
      });
    }

    // GROUPS
    if (action === "groups") {
      return reply({
        success: true,
        available_groups: [],
        my_groups: [],
        message: "Group operations are awaiting database integration."
      });
    }

    // LOAN AND WITHDRAWAL OPERATIONS
    if (
      action === "withdrawal_request" ||
      action === "loan_request" ||
      action === "repayment_request" ||
      action === "create_group" ||
      action === "join_group"
    ) {
      return reply({
        error: "This operation is not enabled yet. Your request has not moved any money."
      }, 501);
    }

    // ADMIN OVERVIEW
    if (action === "admin_overview") {
      if (!isSuperAdmin) {
        return reply({ error: "Super Admin access required." }, 403);
      }

      const [members, savings, loans] = await Promise.all([
        admin.from("profiles").select("id", { count: "exact", head: true }),
        admin.from("savings_requests")
          .select("id", { count: "exact", head: true })
          .eq("status", "pending"),
        admin.from("loan_applications")
          .select("id", { count: "exact", head: true })
      ]);

      if (members.error || savings.error || loans.error) {
        return reply({ error: "Could not load administrator overview." }, 500);
      }

      return reply({
        success: true,
        overview: {
          total_members: members.count || 0,
          pending_requests: savings.count || 0,
          loan_applications: loans.count || 0
        },
        members: [],
        payment_requests: [],
        loans: []
      });
    }

    // ADMIN-ONLY OPERATIONS
    if (action.startsWith("admin_") && !isAdmin) {
      return reply({ error: "Administrator access required." }, 403);
    }

    return reply({ error: "Unknown TRUST operation." }, 400);

  } catch (error) {
    console.error("TRUST API error:", error);
    return reply({ error: "An unexpected server error occurred." }, 500);
  }
});
