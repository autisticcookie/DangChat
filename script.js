
// ==================================
// SUPABASE CONNECTION
// ==================================

const SUPABASE_URL = "https://wsbxreewimndrdppnvuj.supabase.co";

// Keep your existing Supabase publishable key here.
const SUPABASE_KEY = "sb_publishable_BF8pGlewrYwnt3O6F41dNA_vf69ztnX";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

let currentUser = null;
let currentProfileId = null;

let activeServerId = null;
let activeChannelId = null;
let messageSubscription = null;
let latestInviteLink = "";

const $ = (id) => document.getElementById(id);


// ==================================
// GOOGLE SIGN IN
// ==================================

$("google-login").addEventListener("click", async () => {
  const { error } = await supabaseClient.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: "https://dangchat.vercel.app/"
    }
  });

  if (error) alert(error.message);
});


// ==================================
// LOAD ACCOUNT
// ==================================

async function loadAccountSetup() {
  const { data, error } = await supabaseClient.auth.getUser();

  if (error || !data.user) return;

  currentUser = data.user;

  $("google-login").style.display = "none";
  $("user-id").textContent = currentUser.id;

  const { data: profile, error: profileError } =
    await supabaseClient
      .from("profiles")
      .select("id, username")
      .eq("id", currentUser.id)
      .maybeSingle();

  if (profileError) {
    $("account-setup").style.display = "block";
    $("setup-message").textContent = profileError.message;
    return;
  }

  if (profile) {
    showSocialApp();
  } else {
    $("account-setup").style.display = "block";
  }
}


// ==================================
// CREATE ACCOUNT
// ==================================

$("setup-form").addEventListener("submit", async (e) => {
  e.preventDefault();

  const username = $("username").value.trim();
  const password = $("password").value;
  const confirm = $("confirm-password").value;

  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
    $("setup-message").textContent =
      "Username must be 3-20 characters. Use letters, numbers and underscores.";
    return;
  }

  if (password.length < 8) {
    $("setup-message").textContent =
      "Password must be at least 8 characters.";
    return;
  }

  if (password !== confirm) {
    $("setup-message").textContent = "Passwords do not match!";
    return;
  }

  $("create-account").disabled = true;
  $("setup-message").textContent = "Creating account...";

  try {
    const { error: passwordError } =
      await supabaseClient.auth.updateUser({ password });

    if (passwordError) throw passwordError;

    const { error } = await supabaseClient
      .from("profiles")
      .insert({
        id: currentUser.id,
        username: username
      });

    if (error) {
      $("setup-message").textContent =
        error.code === "23505"
          ? "That username is already taken!"
          : error.message;
      return;
    }

    $("account-setup").style.display = "none";
    showSocialApp();

  } catch (error) {
    $("setup-message").textContent = error.message;
  } finally {
    $("create-account").disabled = false;
  }
});


// ==================================
// SHOW SOCIAL APP
// ==================================

function showSocialApp() {
  $("account-setup").style.display = "none";
  $("social-app").style.display = "block";

  loadServers();
  checkInviteLink();
}


// ==================================
// SEARCH USERS
// ==================================

$("search-form").addEventListener("submit", async (e) => {
  e.preventDefault();

  const term = $("search-input").value.trim();

  if (!term) return;

  $("search-message").textContent = "Searching...";
  $("search-results").replaceChildren();

  const { data, error } = await supabaseClient
    .from("profiles")
    .select("id, username")
    .ilike("username", `%${term}%`)
    .neq("id", currentUser.id)
    .limit(20);

  if (error) {
    $("search-message").textContent = error.message;
    return;
  }

  if (!data.length) {
    $("search-message").textContent = "No users found.";
    return;
  }

  $("search-message").textContent =
    `Found ${data.length} user(s).`;

  data.forEach((user) => {
    const item = document.createElement("div");
    item.className = "user-item";

    const name = document.createElement("span");
    name.textContent = user.username;

    const viewButton = document.createElement("button");
    viewButton.textContent = "View Profile";

    viewButton.addEventListener("click", () => {
      showProfile(user.id);
    });

    item.append(name, viewButton);
    $("search-results").appendChild(item);
  });
});


// ==================================
// SHOW A PROFILE
// ==================================

async function showProfile(profileId) {
  currentProfileId = profileId;

  $("profile-view").style.display = "block";
  $("profile-username").textContent = "Loading profile...";

  const { data: profile, error } = await supabaseClient
    .from("profiles")
    .select("id, username")
    .eq("id", profileId)
    .single();

  if (error || !profile) {
    $("profile-username").textContent = "Profile not found.";
    return;
  }

  $("profile-username").textContent = profile.username;

  const { data: followers, error: followersError } =
    await supabaseClient
      .from("follows")
      .select("follower_id")
      .eq("following_id", profileId);

  const { data: following, error: followingError } =
    await supabaseClient
      .from("follows")
      .select("following_id")
      .eq("follower_id", profileId);

  if (followersError || followingError) {
    $("app-message").textContent =
      followersError?.message || followingError?.message;
    return;
  }

  const followerIds = followers.map(row => row.follower_id);
  const followingIds = following.map(row => row.following_id);

  $("followers-count").textContent =
    `Followers (${followerIds.length})`;

  $("following-count").textContent =
    `Following (${followingIds.length})`;

  const followButton = $("follow-button");

  if (profileId === currentUser.id) {
    followButton.style.display = "none";
  } else {
    followButton.style.display = "inline-block";

    const { data: existingFollow } = await supabaseClient
      .from("follows")
      .select("follower_id")
      .eq("follower_id", currentUser.id)
      .eq("following_id", profileId)
      .maybeSingle();

    followButton.textContent = existingFollow
      ? "Unfollow"
      : "Follow";
  }

  await renderUserList(
    $("followers-list"),
    followerIds,
    "No followers yet."
  );

  await renderUserList(
    $("following-list"),
    followingIds,
    "Not following anyone yet."
  );
}


// ==================================
// DISPLAY FOLLOWER / FOLLOWING LISTS
// ==================================

async function renderUserList(container, ids, emptyMessage) {
  container.replaceChildren();

  if (!ids.length) {
    container.textContent = emptyMessage;
    return;
  }

  const { data, error } = await supabaseClient
    .from("profiles")
    .select("id, username")
    .in("id", ids);

  if (error) {
    container.textContent = error.message;
    return;
  }

  data.forEach((user) => {
    const item = document.createElement("div");
    item.className = "user-item";

    const name = document.createElement("span");
    name.textContent = user.username;

    const button = document.createElement("button");
    button.textContent = "View Profile";

    button.addEventListener("click", () => {
      showProfile(user.id);
    });

    item.append(name, button);
    container.appendChild(item);
  });
}


// ==================================
// FOLLOW / UNFOLLOW
// ==================================

$("follow-button").addEventListener("click", async () => {
  if (!currentProfileId) return;

  const button = $("follow-button");
  button.disabled = true;

  try {
    const { data: existingFollow, error: lookupError } =
      await supabaseClient
        .from("follows")
        .select("follower_id")
        .eq("follower_id", currentUser.id)
        .eq("following_id", currentProfileId)
        .maybeSingle();

    if (lookupError) throw lookupError;

    if (existingFollow) {
      const { error } = await supabaseClient
        .from("follows")
        .delete()
        .eq("follower_id", currentUser.id)
        .eq("following_id", currentProfileId);

      if (error) throw error;

    } else {
      const { error } = await supabaseClient
        .from("follows")
        .insert({
          follower_id: currentUser.id,
          following_id: currentProfileId
        });

      if (error) throw error;
    }

    await showProfile(currentProfileId);

  } catch (error) {
    $("app-message").textContent = error.message;
  } finally {
    button.disabled = false;
  }
});


// ==================================
// CLICK COUNTS TO VIEW LISTS
// ==================================

$("followers-count").addEventListener("click", () => {
  $("followers-list").scrollIntoView({ behavior: "smooth" });
});

$("following-count").addEventListener("click", () => {
  $("following-list").scrollIntoView({ behavior: "smooth" });
});

$("my-profile-button").addEventListener("click", () => {
  showProfile(currentUser.id);
});


// ==================================
// DANGCHAT SERVER SYSTEM
// ==================================


// LOAD SERVERS

async function loadServers() {
  if (!currentUser) return;

  const list = $("server-list");
  list.replaceChildren();

  const { data: memberships, error } = await supabaseClient
    .from("server_members")
    .select("server_id")
    .eq("user_id", currentUser.id);

  if (error) {
    $("server-message").textContent = error.message;
    return;
  }

  if (!memberships.length) {
    $("server-message").textContent =
      "You haven't joined any servers yet.";
    return;
  }

  const serverIds = memberships.map(row => row.server_id);

  const { data: servers, error: serverError } = await supabaseClient
    .from("servers")
    .select("id, name")
    .in("id", serverIds);

  if (serverError) {
    $("server-message").textContent = serverError.message;
    return;
  }

  $("server-message").textContent = "";

  servers.forEach(server => {
    const button = document.createElement("button");
    button.textContent = server.name;

    button.addEventListener("click", () => {
      openServer(server.id);
    });

    list.appendChild(button);
  });
}


// CREATE SERVER

$("create-server-form").addEventListener("submit", async (e) => {
  e.preventDefault();

  const name = $("server-name").value.trim();

  if (!name) return;

  $("server-message").textContent = "Creating server...";

  const { data, error } = await supabaseClient
    .from("servers")
    .insert({
      name: name,
      owner_id: currentUser.id
    })
    .select("id")
    .single();

  if (error) {
    $("server-message").textContent = error.message;
    return;
  }

  $("server-name").value = "";
  $("server-message").textContent = "Server created!";

  await loadServers();
  await openServer(data.id);
});


// OPEN SERVER

async function openServer(serverId) {
  activeServerId = serverId;
  activeChannelId = null;

  if (messageSubscription) {
    await supabaseClient.removeChannel(messageSubscription);
    messageSubscription = null;
  }

  $("server-panel").style.display = "block";
  $("text-channel-panel").style.display = "none";
  $("voice-channel-panel").style.display = "none";
  $("copy-invite-button").style.display = "none";

  latestInviteLink = "";

  const { data: server, error } = await supabaseClient
    .from("servers")
    .select("id, name")
    .eq("id", serverId)
    .single();

  if (error) {
    $("server-message").textContent = error.message;
    return;
  }

  $("active-server-name").textContent = server.name;

  await loadChannels();
}


// LOAD CHANNELS

async function loadChannels() {
  const list = $("channel-list");
  list.replaceChildren();

  const { data, error } = await supabaseClient
    .from("server_channels")
    .select("id, name, type")
    .eq("server_id", activeServerId)
    .order("created_at");

  if (error) {
    $("server-message").textContent = error.message;
    return;
  }

  data.forEach(channel => {
    const button = document.createElement("button");

    button.textContent =
      (channel.type === "text" ? "# " : "🔊 ") + channel.name;

    button.addEventListener("click", () => {
      if (channel.type === "text") {
        openTextChannel(channel);
      } else {
        openVoiceChannel(channel);
      }
    });

    list.appendChild(button);
  });
}


// CREATE CHANNEL

$("create-channel-form").addEventListener("submit", async (e) => {
  e.preventDefault();

  if (!activeServerId) return;

  const name = $("channel-name").value.trim();
  const type = $("channel-type").value;

  if (!name) return;

  const { error } = await supabaseClient
    .from("server_channels")
    .insert({
      server_id: activeServerId,
      name: name,
      type: type
    });

  if (error) {
    $("server-message").textContent = error.message;
    return;
  }

  $("channel-name").value = "";
  $("server-message").textContent = "Channel created!";

  await loadChannels();
});


// OPEN TEXT CHANNEL

async function openTextChannel(channel) {
  activeChannelId = channel.id;

  $("text-channel-panel").style.display = "block";
  $("voice-channel-panel").style.display = "none";

  $("active-channel-name").textContent = "# " + channel.name;

  await loadMessages();
  subscribeToMessages();
}


// OPEN VOICE CHANNEL

function openVoiceChannel(channel) {
  $("text-channel-panel").style.display = "none";
  $("voice-channel-panel").style.display = "block";

  $("active-voice-channel-name").textContent =
    "🔊 " + channel.name;
}


// LOAD MESSAGES

async function loadMessages() {
  const list = $("message-list");
  list.replaceChildren();

  const { data, error } = await supabaseClient
    .from("server_messages")
    .select("id, sender_id, content, created_at")
    .eq("channel_id", activeChannelId)
    .order("created_at", { ascending: true })
    .limit(100);

  if (error) {
    list.textContent = error.message;
    return;
  }

  if (!data.length) {
    list.textContent =
      "No messages yet. Start the conversation!";
    return;
  }

  const userIds = [...new Set(data.map(message => message.sender_id))];

  const { data: profiles } = await supabaseClient
    .from("profiles")
    .select("id, username")
    .in("id", userIds);

  const usernames = new Map(
    (profiles || []).map(profile => [profile.id, profile.username])
  );

  data.forEach(message => {
    const item = document.createElement("div");
    item.className = "user-item";

    const text = document.createElement("span");
    const username = usernames.get(message.sender_id) || "Unknown user";

    text.textContent = username + ": " + message.content;

    item.appendChild(text);
    list.appendChild(item);
  });

  list.scrollTop = list.scrollHeight;
}


// SEND MESSAGE

$("send-message-form").addEventListener("submit", async (e) => {
  e.preventDefault();

  if (!activeChannelId) return;

  const input = $("message-input");
  const content = input.value.trim();

  if (!content) return;

  const { error } = await supabaseClient
    .from("server_messages")
    .insert({
      channel_id: activeChannelId,
      sender_id: currentUser.id,
      content: content
    });

  if (error) {
    $("server-message").textContent = error.message;
    return;
  }

  input.value = "";
  await loadMessages();
});


// LIVE MESSAGE UPDATES

function subscribeToMessages() {
  if (messageSubscription) {
    supabaseClient.removeChannel(messageSubscription);
  }

  const channelId = activeChannelId;

  messageSubscription = supabaseClient
    .channel("messages-" + channelId)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "server_messages",
        filter: "channel_id=eq." + channelId
      },
      () => {
        if (activeChannelId === channelId) {
          loadMessages();
        }
      }
    )
    .subscribe();
}


// CREATE INVITE

$("create-invite-button").addEventListener("click", async () => {
  if (!activeServerId) return;

  const code = crypto.randomUUID()
    .replaceAll("-", "")
    .slice(0, 12);

  const { error } = await supabaseClient
    .from("server_invites")
    .insert({
      server_id: activeServerId,
      code: code,
      created_by: currentUser.id
    });

  if (error) {
    $("server-message").textContent = error.message;
    return;
  }

  latestInviteLink =
    window.location.origin + "/?invite=" + code;

  $("copy-invite-button").style.display = "inline-block";
  $("server-message").textContent = "Invite link created!";
});


// COPY INVITE

$("copy-invite-button").addEventListener("click", async () => {
  if (!latestInviteLink) return;

  try {
    await navigator.clipboard.writeText(latestInviteLink);

    $("server-message").textContent = "Invite link copied!";

  } catch (error) {
    $("server-message").textContent =
      "Couldn't copy automatically. Invite link: " + latestInviteLink;
  }
});


// JOIN SERVER

$("join-server-form").addEventListener("submit", async (e) => {
  e.preventDefault();

  const code = $("invite-code").value.trim();

  if (!code) return;

  await joinServer(code);
});


// JOIN USING INVITE CODE

async function joinServer(code) {
  $("server-message").textContent = "Joining server...";

  const { data, error } = await supabaseClient.rpc(
    "join_server_by_invite",
    { p_code: code }
  );

  if (error) {
    $("server-message").textContent = error.message;
    return;
  }

  $("invite-code").value = "";
  $("server-message").textContent = "Successfully joined server!";

  await loadServers();
  await openServer(data);
}


// CHECK FOR INVITE IN URL

async function checkInviteLink() {
  const params = new URLSearchParams(window.location.search);
  const code = params.get("invite");

  if (!code || !currentUser) return;

  window.history.replaceState(
    {},
    document.title,
    window.location.pathname
  );

  await joinServer(code);
}


// ==================================
// RESTORE LOGIN SESSION
// ==================================

async function initializeApp() {
  $("google-login").style.display = "inline-block";

  const { data, error } = await supabaseClient.auth.getSession();

  if (error) {
    $("app-message").textContent = error.message;
    return;
  }

  if (data.session) {
    await loadAccountSetup();
  }
}

initializeApp();
    
