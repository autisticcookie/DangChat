

const SUPABASE_URL = "https://wsbxreewimndrdppnvuj.supabase.co";
const SUPABASE_KEY = "sb_publishable_BF8pGlewrYwnt3O6F41dNA_vf69ztnX";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

document.addEventListener("DOMContentLoaded", () => {
  const button = document.getElementById("google-login");

  if (!button) {
    console.error("Google login button not found!");
    return;
  }

  button.addEventListener("click", async () => {
    console.log("Google button clicked!");

    button.disabled = true;

    try {
      const { error } = await supabaseClient.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: "https://dangchat.vercel.app/"
        }
      });

      if (error) {
        alert("Login failed: " + error.message);
        button.disabled = false;
      }
    } catch (error) {
      alert("Something went wrong: " + error.message);
      button.disabled = false;
    }
  });
});

const setup = document.getElementById("account-setup");
const welcome = document.getElementById("account-welcome");
const message = document.getElementById("setup-message");

async function loadAccountSetup() {
  const { data: { user }, error } =
    await supabaseClient.auth.getUser();

  if (error || !user) return;

  document.getElementById("user-id").textContent = user.id;

  const { data: profile } = await supabaseClient
    .from("profiles")
    .select("username")
    .eq("id", user.id)
    .maybeSingle();

  if (profile) {
    welcome.style.display = "block";
    document.getElementById("welcome-username").textContent =
      "Username: " + profile.username;
  } else {
    setup.style.display = "block";
  }
}

document.getElementById("setup-form")
  .addEventListener("submit", async (e) => {
    e.preventDefault();

    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;
    const confirm = document.getElementById("confirm-password").value;

    if (username.length < 3 || username.length > 20) {
      message.textContent = "Username must be 3-20 characters.";
      return;
    }

    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      message.textContent = "Use only letters, numbers and underscores.";
      return;
    }

    if (password.length < 8) {
      message.textContent = "Password must be at least 8 characters.";
      return;
    }

    if (password !== confirm) {
      message.textContent = "Passwords do not match!";
      return;
    }

    message.textContent = "Creating your account...";

    const { data: { user }, error: userError } =
      await supabaseClient.auth.getUser();

    if (userError || !user) {
      message.textContent = "Please sign in again.";
      return;
    }

    const { error: passwordError } =
      await supabaseClient.auth.updateUser({ password });

    if (passwordError) {
      message.textContent = passwordError.message;
      return;
    }

    const { error } = await supabaseClient
      .from("profiles")
      .insert({
        id: user.id,
        username: username
      });

    if (error) {
      message.textContent =
        error.code === "23505"
          ? "That username is already taken!"
          : error.message;
      return;
    }

    setup.style.display = "none";
    welcome.style.display = "block";

    document.getElementById("welcome-username").textContent =
      "Username: " + username;
  });

loadAccountSetup();
