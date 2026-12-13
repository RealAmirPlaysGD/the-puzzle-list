// Puzzle Lab: Stripe tells this function when a VIP plan is paid.
// It gives the VIP badge and saves the plan.
//
// Deploy in the Supabase Dashboard: Edge Functions -> new function
// "stripe-webhook" -> paste this file -> Deploy.
// Secrets to add: STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET.

import Stripe from "npm:stripe@17";
import { createClient } from "npm:@supabase/supabase-js@2";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") ?? "");
const admin = createClient(
  Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
);

async function giveBadge(userId: string, badgeId: string, give: boolean) {
  if (give) {
    const { data: already } = await admin
      .from("user_badges")
      .select("badge_id")
      .eq("user_id", userId)
      .eq("badge_id", badgeId)
      .maybeSingle();

    if (!already) {
      const { error } = await admin
        .from("user_badges")
        .insert({ user_id: userId, badge_id: badgeId });

      if (error) throw new Error(error.message);
    }

    return;
  }

  const { error } = await admin
    .from("user_badges")
    .delete()
    .eq("user_id", userId)
    .eq("badge_id", badgeId);

  if (error) throw new Error(error.message);
}

Deno.serve(async (req) => {
  const signature = req.headers.get("stripe-signature") ?? "";
  const body = await req.text();
  const secret = Deno.env.get("STRIPE_WEBHOOK_SECRET") ?? "";

  let event: Stripe.Event;

  try {
    event = await stripe.webhooks.constructEventAsync(body, signature, secret);
  } catch (error) {
    console.error("Bad Stripe signature:", error.message);
    return new Response("Bad signature", { status: 400 });
  }

  try {
    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.client_reference_id;

      if (!userId) {
        console.error("Payment without a user id:", session.id);
        return new Response("No user id", { status: 200 });
      }

      // The 4 prices, in cents.
      const plans: Record<number, string> = {
        299: "vip_monthly",
        2999: "vip_yearly",
        149: "basic_monthly",
        1499: "basic_yearly"
      };

      const plan = plans[session.amount_total ?? 0] ?? "vip";

      const { error } = await admin.from("vip_members").upsert(
        {
          user_id: userId,
          plan,
          price: String(session.amount_total ?? ""),
          stripe_session_id: session.id,
          active: true
        },
        { onConflict: "user_id" }
      );

      if (error) throw new Error(error.message);

      await giveBadge(userId, "vip", true);

      // Save the user on the subscription, so a cancel finds them again.
      if (session.subscription) {
        await stripe.subscriptions.update(String(session.subscription), {
          metadata: { user_id: userId }
        });
      }
    }

    if (event.type === "customer.subscription.deleted") {
      const sub = event.data.object as Stripe.Subscription;
      const userId = sub.metadata?.user_id;

      if (userId) {
        await admin
          .from("vip_members")
          .update({ active: false })
          .eq("user_id", userId);

        await giveBadge(userId, "vip", false);
      }
    }
  } catch (error) {
    console.error("Webhook error:", error.message);
    return new Response("Error", { status: 500 });
  }

  return new Response("ok", { status: 200 });
});
