// Everything Luke might change lives in this one file. Nothing secret belongs here: anyone can read it.
export const CONFIG = {
  /* ---------- Connect the back end (step 3 in START-HERE) ----------
     Both values are made to be public. The database rules are what keep records private.
     NEVER paste a key that says "service_role" or "secret" here. */
  supabaseUrl: 'https://sswuubnksruunwvncdba.supabase.co',        // like https://abcdefgh.supabase.co
  supabaseKey: 'sb_publishable_lQ8L7oTrRh-47Nfk2_0FwA_lLj0pdub',        // the "publishable" (or older "anon") key

  /* ---------- Links ---------- */
  site: 'https://fitwithluke.com',
  email: 'lukeh@fitwithluke.com',
  calendly: 'https://calendly.com/fitwithluke/30min',
  whatsapp: '',           // digits only with country code. Luke's Claude copies it from the dance page.
  instagram: 'https://www.instagram.com/_lukeholloway/',
  youtube: 'https://youtube.com/@fitwithluke1',
  tiktok: 'https://tiktok.com/@the.lukejosephh',
  dancePage: '/group-training/',
  faithCommunity: 'https://tally.so/r/gDZqxK',
  freeWorkout: 'https://linktr.ee/fitwithluke_',   // people get this after they leave an email. A direct link to the workouts is better.

  /* ---------- Offers ---------- */
  dancePrice: '$107 a month',       // LUKE CONFIRMS, like '$107 a month'. Blank points to the dance page, where his price is.
  danceStart: 'February 1',   // Blank opens a waitlist. With a date, the button goes to the dance page to pay.
  takesMinors: true,      // false hides the "my child" choice

  /* ---------- Dancer clips. The same two videos as the dance page, so nothing is copied. Empty hides the section. ---------- */
  results: [
    { title: "'Ori Tahiti", note: 'Start, then 32 days', video: '/group-training/testimonial-2.mp4', poster: '/group-training/testimonial-2-poster.jpg', shape: '9 / 16' },
    { title: 'Hula', note: 'Start, then one month', video: '/group-training/testimonial-3.mp4', poster: '/group-training/testimonial-3-poster.jpg', shape: '1 / 1' },
  ],

  /* ---------- Reviews. Only real ones, with the person's permission. Three is right. Empty hides the section. ---------- */
  reviews: [
    { quote: "Had the best coach to condition 🫶🫶 literally cannot thank you enough feeling more confident to do ori!! Doing a piece with some tifene and floor work and honestly don't think I'd be doing it without your guidance and support 🙏🙏", name: 'Maia', who: '' },
    { quote: "This was one of the most empowering things I have done to help improve my dance technique! At 38 I just thought I was doomed to have creaky knees and was starting to think I was just slowing down after dancing for 21 years. The last 3 months proved me wrong and I feel stronger than ever. Super proud of all of us for taking this leap 🥰🥰", name: 'Kim', who: '' },
    { quote: "Yeah 🥹 Every time I look at the clips I feel so overwhelmed with joy because I was able to do that on that stage, uff ... a dream come true. I will say it was a bit tough, sometimes I did doubt myself but I'm glad I kept going with doubts and fears.", name: 'Steph', who: '' },
    // { quote: 'What they said, in their words', name: 'First name, last initial', who: 'What they train for', photo: 'file.jpg' },
  ],

  /* ---------- Photos. These four came from Luke's own Instagram, so LUKE APPROVES them before launch and checks with
     whoever took them (START-HERE step 1). To change one, put the file in fwl/img and its name here. Blank ones stay hidden.
     hero: fills the top of the page. Landscape, 1800 px wide or more, with Luke right of the middle and a calm left side.
     heroVideo: a silent clip instead, like 'hero.mp4', 10 seconds, under 4 MB. Keep hero filled in too, for slow phones.
     dancers, athletes, football: portrait, about 1080 x 1350. Get a yes from anyone else in a photo. ---------- */
  photos: { hero: 'hero.jpg', heroVideo: '', dancers: 'dancers.jpg', athletes: 'athletes.jpg', football: 'football.jpg' },
  showSlots: false,       // true draws a labelled box where each photo, review, price and date will go. Never leave it on.

  /* ---------- Ads (optional). Only the public home page uses it, never the athlete or coach pages. ---------- */
  metaPixelId: '',

  /* ---------- What people agree to. Have a lawyer read both before real athletes sign in. ---------- */
  leadConsent: 'Luke Holloway (Fit With Luke) can email me about coaching and training.',
  freeConsent: 'You get the workouts, and Luke can email you about training. Tell him to stop any time.',
  whatsappConsent: 'He can also message me on WhatsApp or text at this number. This is optional.',
  waiverVersion: '2027-01-draft',
  waiver: [
    'Training has risks, including injury. I take part by choice and stop if something hurts.',
    'I am healthy enough to train, or a doctor has cleared me. The app does not give medical advice.',
    'Luke can see what I log here so he can coach me. Other athletes cannot.',
    'I can ask Luke to download or delete my records at any time.',
  ],
};
