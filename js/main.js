/* ==========================================================================
   Minas Piscinas — Interações e integração com WhatsApp
   ========================================================================== */
(function () {
  'use strict';

  const config = window.MINAS_CONFIG || {};
  const WHATSAPP_NUMBER = config.whatsappNumber;
  const WHATSAPP_BASE = `https://wa.me/${WHATSAPP_NUMBER}`;
  const DEFAULT_MESSAGE = 'Olá! Gostaria de saber mais sobre as piscinas de vinil e os serviços da Minas Piscinas.';

  function whatsappUrl(message) {
    return `${WHATSAPP_BASE}?text=${encodeURIComponent(message || DEFAULT_MESSAGE)}`;
  }

  /* --- Aplica os dados centralizados em config.js --- */
  function applyConfig() {
    const fields = {
      phone: config.phone && config.phone.display,
      phoneHref: config.phone && config.phone.href,
      whatsapp: config.whatsapp && config.whatsapp.display,
      whatsappName: config.whatsapp && config.whatsapp.contactName,
      whatsappHref: `tel:+${WHATSAPP_NUMBER}`,
      secondaryPhone: config.secondaryPhone && config.secondaryPhone.display,
      secondaryPhoneHref: config.secondaryPhone && config.secondaryPhone.href,
      email: config.email,
      emailHref: config.email ? `mailto:${config.email}` : '',
      address: config.address,
      addressShort: config.addressShort,
      facebookHref: config.facebook
    };

    document.querySelectorAll('[data-contact-field]').forEach((el) => {
      const value = fields[el.dataset.contactField];
      if (!value) return;
      if (el.hasAttribute('href')) el.setAttribute('href', value);
      else el.textContent = value;
    });

    document.querySelectorAll('[data-whatsapp-link]').forEach((el) => {
      el.setAttribute('href', whatsappUrl(DEFAULT_MESSAGE));
    });

    const year = document.getElementById('year');
    if (year) year.textContent = String(new Date().getFullYear());
  }

  /* --- Cabeçalho sticky e menu mobile --- */
  function setupHeaderAndMenu() {
    const header = document.querySelector('.site-header');
    const toggle = document.getElementById('menu-toggle');
    const nav = document.getElementById('primary-nav');

    const onScroll = () => {
      if (header) header.classList.toggle('is-scrolled', window.scrollY > 40);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    if (!toggle || !nav) return;

    const setMenu = (open) => {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
      nav.classList.toggle('is-open', open);
    };

    toggle.addEventListener('click', () => {
      setMenu(toggle.getAttribute('aria-expanded') !== 'true');
    });

    nav.addEventListener('click', (event) => {
      if (event.target.closest('a')) setMenu(false);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        toggle.focus();
      }
    });

    document.addEventListener('click', (event) => {
      if (toggle.getAttribute('aria-expanded') === 'true' &&
          !nav.contains(event.target) && !toggle.contains(event.target)) {
        setMenu(false);
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 940) setMenu(false);
    });
  }

  /* --- Destaca o item ativo da navegação --- */
  function setupActiveNav() {
    const links = Array.from(document.querySelectorAll('.primary-nav .nav-link[href^="#"]'));
    const targets = links
      .map((link) => document.querySelector(link.getAttribute('href')))
      .filter(Boolean);

    if (!('IntersectionObserver' in window) || !targets.length) return;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((link) => {
          link.classList.toggle('is-active', link.getAttribute('href') === `#${entry.target.id}`);
        });
      });
    }, { rootMargin: '-28% 0px -62% 0px', threshold: 0 });

    targets.forEach((target) => observer.observe(target));
  }

  /* --- Animações suaves na rolagem --- */
  function setupReveal() {
    const items = document.querySelectorAll('.reveal');
    if (!items.length) return;

    if (!document.documentElement.classList.contains('js-animations') ||
        !('IntersectionObserver' in window)) {
      items.forEach((item) => item.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        obs.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

    items.forEach((item) => observer.observe(item));
  }

  /* --- Botões que direcionam ao formulário com interesse pré-selecionado --- */
  function setupInterestButtons() {
    const interestSelect = document.getElementById('interesse');
    const booking = document.getElementById('agendamento');
    const nomeInput = document.getElementById('nome');

    document.querySelectorAll('[data-interest]').forEach((button) => {
      button.addEventListener('click', () => {
        if (interestSelect) {
          interestSelect.value = button.dataset.interest;
          setFieldError(interestSelect, '');
        }
        if (booking) booking.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (nomeInput) {
          window.setTimeout(() => {
            nomeInput.focus({ preventScroll: true });
          }, 550);
        }
      });
    });
  }

  /* --- Formulário validado → WhatsApp --- */
  function setFieldError(field, message) {
    const errorSlot = document.getElementById(`err-${field.id}`);
    if (errorSlot) errorSlot.textContent = message;
    if (message) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
  }

  function formatPhone(value) {
    const digits = value.replace(/\D/g, '').slice(0, 11);
    if (digits.length <= 2) return digits.length ? `(${digits}` : '';
    if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    const split = digits.length === 11 ? 7 : 6;
    return `(${digits.slice(0, 2)}) ${digits.slice(2, split)}-${digits.slice(split)}`;
  }

  function setupForm() {
    const form = document.getElementById('visit-form');
    if (!form) return;

    const summary = document.getElementById('form-summary');
    const telefone = document.getElementById('telefone');
    const fields = ['nome', 'telefone', 'cidade', 'interesse'].map((id) => document.getElementById(id));

    if (telefone) {
      telefone.addEventListener('input', () => {
        telefone.value = formatPhone(telefone.value);
      });
    }

    fields.forEach((field) => {
      if (!field) return;
      field.addEventListener('input', () => {
        if (field.getAttribute('aria-invalid') === 'true') setFieldError(field, '');
        if (summary) { summary.textContent = ''; summary.className = 'form-summary'; }
      });
      field.addEventListener('change', () => {
        if (field.getAttribute('aria-invalid') === 'true') setFieldError(field, '');
        if (summary) { summary.textContent = ''; summary.className = 'form-summary'; }
      });
    });

    const submitToWhatsApp = (event) => {
      if (event) event.preventDefault();
      let firstInvalid = null;

      const validate = (field, condition, message) => {
        setFieldError(field, condition ? '' : message);
        if (!condition && !firstInvalid) firstInvalid = field;
      };

      const nome = document.getElementById('nome');
      const cidade = document.getElementById('cidade');
      const interesse = document.getElementById('interesse');
      const horario = document.getElementById('horario');
      const informacoes = document.getElementById('informacoes');

      validate(nome, nome.value.trim().length >= 3, 'Informe seu nome completo.');
      const phoneDigits = telefone.value.replace(/\D/g, '');
      validate(telefone, phoneDigits.length === 10 || phoneDigits.length === 11,
        'Informe um telefone válido com DDD.');
      validate(cidade, cidade.value.trim().length >= 2, 'Informe sua cidade.');
      validate(interesse, Boolean(interesse.value), 'Selecione o tipo de interesse.');

      if (firstInvalid) {
        if (summary) {
          summary.textContent = 'Verifique os campos destacados antes de continuar.';
          summary.className = 'form-summary is-error';
        }
        firstInvalid.focus();
        return;
      }

      if (summary) { summary.textContent = ''; summary.className = 'form-summary'; }

      const lines = [
        'Olá! Gostaria de agendar uma visita técnica com a Minas Piscinas.',
        '',
        `Nome completo: ${nome.value.trim()}`,
        `Telefone / WhatsApp: ${telefone.value.trim()}`,
        `Cidade: ${cidade.value.trim()}`,
        `Tipo de interesse: ${interesse.value}`,
        `Melhor horário para contato: ${horario.value || 'A combinar'}`
      ];

      const extra = informacoes.value.trim();
      if (extra) lines.push(`Informações adicionais: ${extra}`);

      const url = whatsappUrl(lines.join('\n'));
      const opened = window.open(url, '_blank', 'noopener,noreferrer');

      if (opened) {
        if (summary) {
          summary.textContent = 'Mensagem preparada no WhatsApp. Conclua o envio por lá para registrar seu agendamento.';
          summary.className = 'form-summary is-info';
        }
      } else {
        window.location.href = url;
      }
    };

    form.addEventListener('submit', submitToWhatsApp);
    const submitButton = form.querySelector('button[type="submit"]');
    if (submitButton) submitButton.addEventListener('click', submitToWhatsApp);
  }

  /* --- Lightbox da galeria --- */
  function setupLightbox() {
    const items = Array.from(document.querySelectorAll('.gallery-item'));
    const lightbox = document.getElementById('lightbox');
    if (!items.length || !lightbox) return;

    const image = document.getElementById('lightbox-image');
    const caption = document.getElementById('lightbox-caption');
    const counter = document.getElementById('lightbox-counter');
    const closeBtn = lightbox.querySelector('.lightbox-close');
    const prevBtn = lightbox.querySelector('.lightbox-prev');
    const nextBtn = lightbox.querySelector('.lightbox-next');

    let current = 0;
    let lastFocused = null;

    const show = (index) => {
      current = (index + items.length) % items.length;
      const item = items[current];
      const img = item.querySelector('img');
      image.src = item.dataset.full || img.src;
      image.alt = item.dataset.alt || img.alt || '';
      caption.textContent = item.dataset.caption || '';
      counter.textContent = `${current + 1} / ${items.length}`;

      const preload = new Image();
      preload.src = items[(current + 1) % items.length].dataset.full;
    };

    const open = (index) => {
      lastFocused = document.activeElement;
      show(index);
      lightbox.hidden = false;
      document.body.classList.add('lightbox-open');
      if (closeBtn) closeBtn.focus();
    };

    const close = () => {
      lightbox.hidden = true;
      document.body.classList.remove('lightbox-open');
      image.removeAttribute('src');
      if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
    };

    items.forEach((item, index) => {
      item.addEventListener('click', () => open(index));
    });

    lightbox.querySelectorAll('[data-close-lightbox]').forEach((el) => {
      el.addEventListener('click', close);
    });

    if (prevBtn) prevBtn.addEventListener('click', () => show(current - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => show(current + 1));

    document.addEventListener('keydown', (event) => {
      if (lightbox.hidden) return;
      if (event.key === 'Escape') close();
      else if (event.key === 'ArrowLeft') show(current - 1);
      else if (event.key === 'ArrowRight') show(current + 1);
      else if (event.key === 'Tab') {
        // Mantém o foco dentro do lightbox
        const focusable = [closeBtn, prevBtn, nextBtn].filter(Boolean);
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });
  }

  /* --- Inicialização --- */
  function init() {
    applyConfig();
    setupHeaderAndMenu();
    setupActiveNav();
    setupReveal();
    setupInterestButtons();
    setupForm();
    setupLightbox();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
