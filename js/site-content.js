/* ==================================================================
   Site content: the one list of projects, photographs, films and
   drawings. The page reads its counts from here and the laptop reads
   its folders from here, so names and numbers cannot drift apart.

   ONE PROJECT = ONE FOLDER. Every project names its own case-study file
   and its own preview (laptop/previews/<project>/). Nothing is scanned
   and nothing is substituted. `node scripts/check-content.mjs` checks it.
   ================================================================== */
window.SITE_CONTENT = {
  projects: [
    { key: 'tagx',         name: 'TAGX',         about: 'Creative services marketplace',        src: 'TAGX-publishable-case-study.html' },
    { key: 'pop-upi',      name: 'POP UPI',      about: 'Digital payments, desktop',            src: 'POP_UPI_Desktop_CaseStudy_Animated.html' },
    { key: 'rbi-redesign', name: 'RBI Redesign', about: 'Public-service website',               src: 'RBI_CaseStudy_Animated.html' },
    { key: '3d-portfolio', name: '3D Portfolio', about: 'Portfolio design system',              src: 'Portfolio_design-system.html' },
    { key: 'neeru',        name: 'Neeru',        about: 'Village water supply app',             src: 'Neeru-case-study.html' }
  ],
  caseStudy2: [
    { key: 'cs2-tagx',           name: 'TAGX',           about: 'Creative services marketplace', src: 'cs2-tagx-case-study.html' },
    { key: 'cs2-pop-desktop',    name: 'POP Desktop',    about: 'Digital payments, desktop',     src: 'cs2-pop-desktop.html' },
    { key: 'cs2-rbi-redesign',   name: 'RBI Redesign',   about: 'Public-service website',        src: 'cs2-rbi-redesign.html' },
    { key: 'cs2-teams-redesign', name: 'Teams Redesign', about: 'Workplace chat and meetings',   src: 'cs2-teams-redesign.html' }
  ],
  media: {
    photos: [
      "548135477_17907573510231868_974938798159886771_n.webp",
      "625973079_17923596600231868_7020002077859966469_n.webp",
      "653398533_17929286595231868_1940025430470734941_n.webp",
      "SaveVid.Net_625258052_17923626684231868_313472440058882886_n.jpg",
      "SaveVid.Net_625449197_17923626720231868_9085159601143644479_n.jpg",
      "SaveVid.Net_625970553_17923626702231868_3699082631112119949_n.jpg",
      "SaveVid.Net_627002920_17923626738231868_3889022696531305817_n.jpg",
      "WhatsApp Image 2026-08-24 at 7.36.41 PM (1).jpeg",
      "WhatsApp Image 2026-08-24 at 7.36.41 PM.jpeg",
      "WhatsApp Image 2026-08-24 at 7.36.42 PM (1).jpeg",
      "WhatsApp Image 2026-08-24 at 7.36.42 PM.jpeg",
      "WhatsApp Image 2026-09-18 at 6.00.08 PM.jpeg",
    ],
    films: [
      "AQMPKa1AgTKHLYUUjRasU1JA0uEvuGJR2zmyEd7orCPI-k4JzbCTC7B2_dFTPSTQ1qIBsk5BvgRhhmHnmlQP0rJUi6jbNW26GQiKc6s.mp4",
      "AQNFq8KOUPbM9RBVLOnoLCYhh6S5yXw7iwFehuoVix_F5Ij2anpikQWvSJ4va6l44rQCHQE6A--hJHaik2obnays.mp4",
      "AQO5LWUYIQm-Pl5ir9l6tAovtje1zIhZUZl4zf4EYGH7mMllz0LBjoDcsOS-zlEnWeRubnvmRt2M77nOjAtT5ekLDfXC_sP5nu9rd_k.mp4",
      "AQOGI-ZsLxrzPsan7wYDbWZJC5luRzQ_X7xuOnvUMNPDe3pEIPMYktLkbFckK-Fiyewu5lGg_PS7iBbfnpIH3cWXCJ1UodbtDD8N3CI.mp4",
      "AQOXiNzTU3fJUrvOUPIAOH5uDjTI24j45Y-VZjb2mYAnMkYwnVVFNlc0DpFWapcGjNGy1cggnYxO1VyoeFv_1unuFodzDh9q_mG4XxA.mp4",
      "AQOfRoQoumTSNgMHzl0x-kZGn8gYArvGePhI1mnvTEsYQR4mTTMEfQp2vvASIEhfaKBrs70imyq6qznrAjuy3s_dRGvpnvgUA1Be3sM.mp4",
      "AQP0t8xkX8iUiz4Cv-Sh_OeKRHgMcKApAJc3dcsp10U_HCgKC4fPuNYbzH31PeWBKSYRJZzBVlzMAvwwQMbaDZWvWTw1Mbq607KWSns.mp4",
      "AQPb6HknQtIkww37cG9KqSTCipadMZN_NRIRnt2IZtZ4ZEuDHRM7KkGxW15anLVR6PsVGSFul3_nYlSEjTwXuEj1WvhX2sTsQ4ZanBc.mp4",
    ],
    filmSeconds: [32.4, 12.4, 25.2, 17.2, 7.3, 16.4, 43.0, 10.8],
    drawings: [
      "unnamed.jpg",
      "IMG_20201123_095719.jpg",
      "IMG_20201220_095010.jpg",
      "IMG_20201220_095133.jpg",
      "unnamed (1).jpg",
      "IMG-20201130-WA0057.jpg",
      "IMG-20201130-WA0059.jpg",
      "IMG-20201130-WA0058.jpg",
      "20210106_084752.jpg",
      "IMG-20201226-WA0009.jpg",
      "unnamed (4).jpg",
      "20200928_133535.jpg",
      "20201127_093759.jpg",
      "20210106_085008.jpg",
      "20201201_082745.jpg",
      "IMG_20201219_094434.jpg",
      "Screenshot_20220112-083925_WhatsApp.jpg",
      "unnamed (2).jpg",
      "IMG_20201220_095406.jpg",
      "IMG-20201127-WA0026.jpg",
      "unnamed (5).jpg",
      "unnamed.png",
      "++.jpg",
      "unnamed (3).jpg",
      "unnamed (6).jpg",
      "++++.jpg",
      "IMG-20201130-WA0069.jpg",
      "20210306_070933.jpg",
      "IMG-20201130-WA0068.jpg",
      "IMG_20230913_205123.jpg",
      "Screenshot_20220131-121059_Gallery.jpg",
    ]
  }
};
