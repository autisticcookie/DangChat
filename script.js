
const SUPABASE_URL = "https://wsbxreewimndrdppnvuj.supabase.co";

const SUPABASE_KEY = "sb_publishable_BF8pGlewrYwnt3O6F41dNA_vf69ztnX";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

const loginButton = document.getElementById("google-login");
const setup = document.getElementById("account-setup");
const welcome = document.getElementById("account-welcome");
const message = document.getElementById("setup-message");
const form = document.getElementById("setup-form");

loginButton.addEventListener("click", async () => {
  loginButton.disabled = true;

  const { error } = await supabaseClient.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: "https://dangchat.vercel.app/"
    }
  });

  if (error) {
    alert(error.message);
    loginButton.disabled = false;
  }
});

async function loadAccountSetup() {
  const { data: { user }, error } =
    await supabaseClient.auth.getUser();

  if (error || !user) return;

  loginButton.style.display = "none";

  document.getElementById("user-id").textContent = user.id;

  const { data: profile, error: profileError } =
    await supabaseClient
      .from("profiles")
      .select("username")
      .eq("id", user.id)
      .maybeSingle();

  if (profileError) {
    setup.style.display = "block";
    message.textContent = profileError.message;
    return;
  }

  if (profile) {
    welcome.style.display = "block";

    document.getElementById("welcome-username").textContent =
      "Username: " + profile.username;
  } else {
    setup.style.display = "block";
  }
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const username =
    document.getElementById("username").value.trim();

  const password =
    document.getElementById("password").value;

  const confirm =
    document.getElementById("confirm-password").value;

  const submitButton =
    document.getElementById("create-account");

  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
    message.textContent =
      "Username must be 3-20 characters, using only letters, numbers and underscores.";
    return;
  }

  if (password.length < 8) {
    message.textContent =
      "Password must be at least 8 characters.";
    return;
  }

  if (password !== confirm) {
    message.textContent = "Passwords do not match!";
    return;
  }

  submitButton.disabled = true;
  message.textContent = "Creating your account...";

  try {
    const { data: { user }, error: userError } =
      await supabaseClient.auth.getUser();

    if (userError || !user) {
      message.textContent = "Please sign in again.";
      return;
    }

    const { error: passwordError } =
      await supabaseClient.auth.updateUser({
        password: password
      });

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

  } catch (error) {
    message.textContent = error.message;
  } finally {
    submitButton.disabled = false;
  }
});

loadAccountSetup();
