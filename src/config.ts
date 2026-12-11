// ─────────────────────────────────────────────────────────────
//  WEDDING CONFIG — edit this one file per customer
// ─────────────────────────────────────────────────────────────

export const wedding = {
  bride: "Komal",
  groom: "Neel",
  brideFull: "Komal",
  groomFull: "Neel",
  brideParents: "Daughter of Smt. Kiran devi & Kanhaiya Lal Shah",
  groomParents: "Son of Smt. Leenaben & Gordhanbhai Patel",
  familiesLabel: "With love, the Patel & Shah families",
  hashtag: "#NeelWedsKomal",
  monogram: "N · K",

  // Wedding muhurat (countdown + calendar target)
  dateISO: "2027-01-29T11:00:00+05:30",
  dateLabel: "Friday, 29th January 2027",
  timeLabel: "Muhurat at 11:00 AM",

  venue: {
    name: "Shree Narayan Farm",
    address: "Dhuljipura Road, Vasna Keliya, Gujarat 382225",
    mapsQuery: "Shree Narayan Farm, Dhuljipura Road, Vasna Keliya, Shahibag Gam, Gujarat 382225, India",
    mapsLink: "https://maps.app.goo.gl/KuWWWWnWTNkrjvPu9?g_st=ic",
  },

  music: {
    title: "Aaj Sajeya",
    youtubeId: "L76BGQEoJDs",
    startSeconds: 11,
  },

  verse: {
    hindi: "॥ श्री गणेशाय नमः ॥",
    text: "With the divine blessings of the Almighty and the love of our families, we, Neel & Komal, cordially invite you to join our wedding celebrations and shower us with your love, blessings and best wishes as we embark on our beautiful journey together.",
  },

  events: [
    {
      name: "Ganesh Sthapana",
      icon: "sparkles",
      date: "Thursday, 28th Jan 2027",
      time: "10:00 AM",
      venue: "At our Resident, Rampur",
      note: "Let's invoke the blessings of Shree Ganesh to begin our wedding celebrations.",
    },
    {
      name: "Mandap Muhurat",
      icon: "flower",
      date: "Thursday, 28th Jan 2027",
      time: "10:30 AM Onwards · Lunch at 11:00 AM",
      venue: "At our Resident, Rampur",
      note: "A divine beginning beneath the mandap.",
    },
    {
      name: "Haldi",
      icon: "sun",
      date: "Thursday, 28th Jan 2027",
      time: "Haldi followed by Dinner at 6:00 PM",
      venue: "At our Resident, Rampur",
      note: "A splash of haldi, a shower of blessings.",
    },
    {
      name: "Baraat",
      icon: "music",
      date: "Friday, 29th Jan 2027",
      time: "8:00 AM",
      venue: "Shree Narayan Farm, Keliyavasna, Dhuljipura Road",
      note: "Band, Baaja & Baraat!",
    },
    {
      name: "Wedding & Hasta Melap",
      icon: "heart",
      date: "Friday, 29th Jan 2027",
      time: "11:00 AM",
      venue: "Shree Narayan Farm, Keliyavasna, Dhuljipura Road",
      note: "Two souls, one beautiful beginning.",
    },
  ],
};

// Google Calendar deep link — derived from dateISO so it stays correct.
export const googleCalendarUrl = () => {
  // Convert 2027-01-29T11:00:00+05:30 → 20270129T053000Z
  const start = new Date(wedding.dateISO);
  const end = new Date(start.getTime() + 7 * 60 * 60 * 1000);
  const fmt = (d: Date) =>
    d.toISOString().replace(/[-:]|\.\d{3}/g, "").slice(0, 15) + "Z";
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `${wedding.groom} weds ${wedding.bride}`,
    dates: `${fmt(start)}/${fmt(end)}`,
    details: `${wedding.venue.name} — ${wedding.venue.address}. ${wedding.hashtag}`,
    location: `${wedding.venue.name}, ${wedding.venue.address}`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
};

// Downloadable .ics file (works with Apple / Outlook / any calendar).
export const downloadICS = () => {
  const start = new Date(wedding.dateISO);
  const end = new Date(start.getTime() + 7 * 60 * 60 * 1000);
  const fmt = (d: Date) =>
    d.toISOString().replace(/[-:.]/g, "").slice(0, 15) + "Z";
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//InviteStory//Wedding//EN",
    "BEGIN:VEVENT",
    `UID:${Date.now()}@invitestory`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${wedding.groom} weds ${wedding.bride}`,
    `DESCRIPTION:${wedding.venue.name} — ${wedding.venue.address}`,
    `LOCATION:${wedding.venue.name}\\, ${wedding.venue.address}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${wedding.groom}-${wedding.bride}-wedding.ics`;
  a.click();
  URL.revokeObjectURL(url);
};

export const mapsEmbedUrl = `https://www.google.com/maps?q=${encodeURIComponent(
  wedding.venue.mapsQuery
)}&output=embed`;

export const mapsDirectionsUrl = wedding.venue.mapsLink;
