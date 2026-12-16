window.__ModuleLoader__.load({
  id: '@local/chat-delete',
  factory(require) {
    const React = require('react')
    const { createPortal } = require('react-dom')
    const h = React.createElement
    const NS = 'chatDelete'
    const ROUTE = '/chat-delete/delete'
    const SOURCE = '@local/chat-delete'

    const DICTIONARIES = {
      en: {
        'action.delete': 'Delete chat',
        'dialog.title': 'Delete chat?',
        'dialog.description': 'The chat \u201c{title}\u201d and its stored conversation history will be removed from disk permanently.',
        'dialog.noteActive': 'If the chat is still working, its work is stopped first. Hidden subagent and side histories of this chat are removed too.',
        'dialog.noteArchived': 'A chat that is still loaded in DSH is archived first, so an archived copy can remain under archived chats until DSH restarts.',
        'dialog.confirm': 'Delete',
        'dialog.cancel': 'Cancel',
        'dialog.deleting': 'Deleting\u2026',
        'dialog.close': 'Close',
        'untitled': 'Untitled chat',
        'notice.deleted': 'Chat deleted.',
        'notice.deletedPartial': 'Chat deleted, but some hidden related history could not be removed.',
        'notice.dismiss': 'Dismiss',
        'error.forbidden': 'Only the owner of this DSH host can delete chats.',
        'error.notFound': 'This chat no longer exists.',
        'error.unsupportedBackend': 'This chat is stored by a backend whose data this plugin cannot delete.',
        'error.liveUnavailable': 'This chat is still loaded and cannot be removed safely right now. Restart DSH and try again.',
        'error.archiveFailed': 'Could not stop and archive the chat before deleting it.',
        'error.badRequest': 'The deletion request was rejected.',
        'error.deleteFailed': 'Could not delete all stored chat data. Some data may remain on disk.',
        'error.listFailed': 'Could not read the stored chat list.',
        'error.internal': 'Could not delete the chat because of a plugin error.',
        'error.network': 'Could not reach the DSH host.',
        'error.generic': 'Could not delete the chat.',
      },
      ru: {
        'action.delete': '\u0423\u0434\u0430\u043b\u0438\u0442\u044c \u0447\u0430\u0442',
        'dialog.title': '\u0423\u0434\u0430\u043b\u0438\u0442\u044c \u0447\u0430\u0442?',
        'dialog.description': '\u0427\u0430\u0442 \u00ab{title}\u00bb \u0438 \u0435\u0433\u043e \u0441\u043e\u0445\u0440\u0430\u043d\u0451\u043d\u043d\u0430\u044f \u043f\u0435\u0440\u0435\u043f\u0438\u0441\u043a\u0430 \u0431\u0443\u0434\u0443\u0442 \u043d\u0430\u0432\u0441\u0435\u0433\u0434\u0430 \u0443\u0434\u0430\u043b\u0435\u043d\u044b \u0441 \u0434\u0438\u0441\u043a\u0430.',
        'dialog.noteActive': '\u0415\u0441\u043b\u0438 \u0447\u0430\u0442 \u0435\u0449\u0451 \u0440\u0430\u0431\u043e\u0442\u0430\u0435\u0442, \u0435\u0433\u043e \u0440\u0430\u0431\u043e\u0442\u0430 \u0431\u0443\u0434\u0435\u0442 \u043e\u0441\u0442\u0430\u043d\u043e\u0432\u043b\u0435\u043d\u0430. \u0421\u043a\u0440\u044b\u0442\u044b\u0435 \u0441\u0443\u0431\u0430\u0433\u0435\u043d\u0442\u0441\u043a\u0438\u0435 \u0438 \u0431\u043e\u043a\u043e\u0432\u044b\u0435 \u0438\u0441\u0442\u043e\u0440\u0438\u0438 \u044d\u0442\u043e\u0433\u043e \u0447\u0430\u0442\u0430 \u0442\u0430\u043a\u0436\u0435 \u0443\u0434\u0430\u043b\u044f\u044e\u0442\u0441\u044f.',
        'dialog.noteArchived': 'Чат, который ещё загружен в DSH, сначала архивируется, поэтому его архивная копия может оставаться в архиве до перезапуска DSH.',
        'dialog.confirm': '\u0423\u0434\u0430\u043b\u0438\u0442\u044c',
        'dialog.cancel': '\u041e\u0442\u043c\u0435\u043d\u0430',
        'dialog.deleting': '\u0423\u0434\u0430\u043b\u0435\u043d\u0438\u0435\u2026',
        'dialog.close': '\u0417\u0430\u043a\u0440\u044b\u0442\u044c',
        'untitled': '\u0427\u0430\u0442 \u0431\u0435\u0437 \u043d\u0430\u0437\u0432\u0430\u043d\u0438\u044f',
        'notice.deleted': 'Чат удалён.',
        'notice.deletedPartial': 'Чат удалён, но часть скрытой связанной истории удалить не удалось.',
        'notice.dismiss': 'Закрыть уведомление',
        'error.forbidden': '\u0423\u0434\u0430\u043b\u044f\u0442\u044c \u0447\u0430\u0442\u044b \u043c\u043e\u0436\u0435\u0442 \u0442\u043e\u043b\u044c\u043a\u043e \u0432\u043b\u0430\u0434\u0435\u043b\u0435\u0446 \u044d\u0442\u043e\u0433\u043e \u0445\u043e\u0441\u0442\u0430 DSH.',
        'error.notFound': '\u042d\u0442\u043e\u0433\u043e \u0447\u0430\u0442\u0430 \u0443\u0436\u0435 \u043d\u0435\u0442.',
        'error.unsupportedBackend': '\u042d\u0442\u043e\u0442 \u0447\u0430\u0442 \u0445\u0440\u0430\u043d\u0438\u0442\u0441\u044f \u0432 \u0431\u044d\u043a\u0435\u043d\u0434\u0435, \u0434\u0430\u043d\u043d\u044b\u0435 \u043a\u043e\u0442\u043e\u0440\u043e\u0433\u043e \u044d\u0442\u043e\u0442 \u043f\u043b\u0430\u0433\u0438\u043d \u043d\u0435 \u043c\u043e\u0436\u0435\u0442 \u0443\u0434\u0430\u043b\u0438\u0442\u044c.',
        'error.liveUnavailable': '\u042d\u0442\u043e\u0442 \u0447\u0430\u0442 \u0432\u0441\u0451 \u0435\u0449\u0451 \u0437\u0430\u0433\u0440\u0443\u0436\u0435\u043d, \u043f\u043e\u044d\u0442\u043e\u043c\u0443 \u0441\u0435\u0439\u0447\u0430\u0441 \u0435\u0433\u043e \u043d\u0435\u043b\u044c\u0437\u044f \u0431\u0435\u0437\u043e\u043f\u0430\u0441\u043d\u043e \u0443\u0434\u0430\u043b\u0438\u0442\u044c. \u041f\u0435\u0440\u0435\u0437\u0430\u043f\u0443\u0441\u0442\u0438\u0442\u0435 DSH \u0438 \u043f\u043e\u043f\u0440\u043e\u0431\u0443\u0439\u0442\u0435 \u0441\u043d\u043e\u0432\u0430.',
        'error.archiveFailed': '\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u043e\u0441\u0442\u0430\u043d\u043e\u0432\u0438\u0442\u044c \u0438 \u0430\u0440\u0445\u0438\u0432\u0438\u0440\u043e\u0432\u0430\u0442\u044c \u0447\u0430\u0442 \u043f\u0435\u0440\u0435\u0434 \u0443\u0434\u0430\u043b\u0435\u043d\u0438\u0435\u043c.',
        'error.badRequest': '\u0417\u0430\u043f\u0440\u043e\u0441 \u043d\u0430 \u0443\u0434\u0430\u043b\u0435\u043d\u0438\u0435 \u043e\u0442\u043a\u043b\u043e\u043d\u0451\u043d.',
        'error.deleteFailed': 'Не удалось удалить все сохранённые данные чата. Часть данных может остаться на диске.',
        'error.listFailed': 'Не удалось прочитать список сохранённых чатов.',
        'error.internal': 'Не удалось удалить чат из-за ошибки плагина.',
        'error.network': 'Не удалось связаться с хостом DSH.',
        'error.generic': 'Не удалось удалить чат.',
      },
    }

    const ERROR_KEYS = {
      forbidden: 'error.forbidden',
      not_found: 'error.notFound',
      unsupported_backend: 'error.unsupportedBackend',
      live_without_archive: 'error.liveUnavailable',
      archive_failed: 'error.archiveFailed',
      invalid_request: 'error.badRequest',
      body_too_large: 'error.badRequest',
      delete_failed: 'error.deleteFailed',
      list_failed: 'error.listFailed',
      internal: 'error.internal',
      network: 'error.network',
    }

    const CSS = `
.dshcd-icon-button {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  margin: -4px;
  border: none;
  border-radius: var(--dsw-radius-xs);
  padding: 0;
  background: transparent;
  cursor: pointer;
  color: var(--dsw-alias-label-tertiary);
}
.dshcd-icon-button > svg { width: 14px; height: 14px; }
.dshcd-icon-button:focus-visible { outline-offset: -2px; }
@media (hover: hover) {
  .dshcd-icon-button:hover { color: var(--dsw-alias-state-error-primary); }
}
.dshcd-menu-item {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  min-height: var(--dsh-menu-row-height, 32px);
  padding: 6px 8px;
  border: none;
  border-radius: var(--dsw-radius-md);
  background: transparent;
  cursor: pointer;
  font-family: inherit;
  font-size: 13px;
  line-height: 20px;
  text-align: left;
  color: var(--dsw-alias-state-error-primary);
}
.dshcd-menu-icon {
  display: inline-flex;
  flex: none;
  width: 14px;
  height: 14px;
  align-items: center;
  justify-content: center;
  color: var(--dsw-alias-state-error-primary);
}
.dshcd-menu-icon > svg { width: 14px; height: 14px; }
.dshcd-menu-label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
@media (hover: hover) {
  .dshcd-menu-item:hover { background: var(--dsw-alias-interactive-bg-hover-danger); }
}
.dshcd-menu-item:focus-visible { background: var(--dsw-alias-interactive-bg-hover-danger); outline: none; }
.dshcd-modal-root {
  pointer-events: auto;
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: max(24px, var(--dsh-frame-overlay-top, 24px)) 24px;
}
.dshcd-modal-mask {
  position: absolute;
  inset: 0;
  background: var(--dsw-alias-bg-mask-1);
  backdrop-filter: var(--dsw-mask-blur);
}
.dshcd-modal {
  box-sizing: border-box;
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 20px;
  width: min(380px, 100%);
  padding: 0 0 24px;
  overflow: hidden;
  border: 0;
  border-radius: var(--dsw-radius-panel);
  background: var(--dsw-alias-bg-layer-2);
  box-shadow: var(--dsw-elevation-prominent);
  color: var(--dsw-alias-label-primary);
  font-family: inherit;
  animation: dshcd-modal-enter var(--ds-transition-duration) var(--ds-ease-in-out);
}
@keyframes dshcd-modal-enter { from { opacity: 0; } to { opacity: 1; } }
.dshcd-modal:focus { outline: none; }
@media (prefers-reduced-motion: reduce) { .dshcd-modal { animation: none; } }
.dshcd-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; padding: 22px 24px 0; }
.dshcd-title { margin: 0; font-size: 16px; line-height: 24px; font-weight: 500; color: var(--dsw-alias-label-primary); }
.dshcd-close {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: none;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  cursor: pointer;
  color: var(--dsw-alias-label-secondary);
}
.dshcd-close > svg { width: 14px; height: 14px; }
@media (hover: hover) { .dshcd-close:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); } }
.dshcd-description { margin: 0; padding: 0 24px; font-size: 14px; line-height: 22px; color: var(--dsw-alias-label-primary); }
.dshcd-body { display: flex; flex-direction: column; gap: 10px; margin-top: 8px; padding: 0 24px; }
.dshcd-note { margin: 0; font-size: 13px; line-height: 20px; color: var(--dsw-alias-label-secondary); }
.dshcd-status { margin: 0; font-size: 13px; line-height: 20px; color: var(--dsw-alias-label-secondary); }
.dshcd-error { margin: 0; font-size: 13px; line-height: 20px; color: var(--dsw-alias-state-error-primary); }
.dshcd-footer { display: flex; align-items: center; justify-content: flex-end; gap: 8px; padding: 0 24px; }
.dshcd-button {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 36px;
  padding: 0 14px;
  border: 0.5px solid transparent;
  border-radius: var(--dsw-radius-md);
  background: transparent;
  box-shadow: inset 0 0 0 var(--dsh-hairline-width, 0.5px) var(--dsh-button-outline-color, var(--dsw-alias-border-l3));
  cursor: pointer;
  font-family: inherit;
  font-size: 14px;
  line-height: 22px;
  color: var(--dsw-alias-label-primary);
}
@media (hover: hover) { .dshcd-button:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); } }
.dshcd-button:disabled { cursor: not-allowed; opacity: 0.4; }
.dshcd-button-danger:not(:disabled) { color: var(--dsw-alias-state-error-primary); }
.dshcd-toast {
  position: fixed;
  left: 50%;
  bottom: 24px;
  transform: translateX(-50%);
  z-index: 1001;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: min(420px, calc(100vw - 48px));
  padding: 10px 12px;
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-toast-bg);
  box-shadow: var(--dsw-elevation-prominent);
  color: var(--dsw-alias-toast-label);
  font-size: 13px;
  line-height: 20px;
}
.dshcd-toast:focus { outline: none; }
.dshcd-toast-text { flex: 1; min-width: 0; }
.dshcd-toast-close {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  padding: 0;
  border: none;
  border-radius: var(--dsw-radius-xs);
  background: transparent;
  cursor: pointer;
  color: inherit;
}
.dshcd-toast-close > svg { width: 12px; height: 12px; }
@media (hover: hover) { .dshcd-toast-close:hover { background: var(--dsw-alias-interactive-bg-hover); } }
`

    /** Minimal observable store usable as a slot-injected hook source. */
    function createStore(initial) {
      let value = initial
      const listeners = new Set()
      return {
        getSnapshot() { return value },
        subscribe(listener) {
          listeners.add(listener)
          return () => { listeners.delete(listener) }
        },
        set(next) {
          if (Object.is(next, value)) return
          value = next
          for (const listener of [...listeners]) listener()
        },
      }
    }

    /** Trash glyph matching the 14px row-action icon footprint. */
    function TrashIcon() {
      return h('svg', {
        viewBox: '0 0 16 16',
        width: 14,
        height: 14,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.3,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
        focusable: false,
      },
      h('path', { d: 'M3.2 4.4h9.6' }),
      h('path', { d: 'M6.4 4.4V3.1c0-.5.4-.9.9-.9h1.4c.5 0 .9.4.9.9v1.3' }),
      h('path', { d: 'M4.4 4.6l.6 8.2c.1.6.6 1 1.2 1h3.6c.6 0 1.1-.4 1.2-1l.6-8.2' }),
      h('path', { d: 'M6.8 7v4.2M9.2 7v4.2' }))
    }

    /** Close glyph for the dialog header. */
    function CloseIcon() {
      return h('svg', {
        viewBox: '0 0 16 16',
        width: 14,
        height: 14,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.5,
        strokeLinecap: 'round',
        'aria-hidden': true,
        focusable: false,
      },
      h('path', { d: 'M3.5 3.5l9 9M12.5 3.5l-9 9' }))
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        const requestStore = createStore(null)
        const noticeStore = createStore(null)

        ctx.effect(() => ctx.locale.register(NS, DICTIONARIES), 'chat-delete: locale')
        ctx.effect(() => {
          const style = document.createElement('style')
          style.setAttribute('data-dsh-plugin', SOURCE)
          style.textContent = CSS
          document.head.appendChild(style)
          return () => { style.remove() }
        }, 'chat-delete: styles')

        async function requestDelete(sessionId) {
          let response
          try {
            response = await fetch(ROUTE, {
              method: 'POST',
              credentials: 'same-origin',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ sessionId }),
            })
          } catch (error) {
            const failure = new Error(error instanceof Error ? error.message : String(error))
            failure.code = 'network'
            throw failure
          }
          let payload = null
          try {
            payload = await response.json()
          } catch {
            payload = null
          }
          if (!response.ok || payload?.ok !== true) {
            const failure = new Error(
              typeof payload?.message === 'string' && payload.message.length > 0
                ? payload.message
                : `HTTP ${response.status}`,
            )
            failure.code = typeof payload?.code === 'string' ? payload.code : 'internal'
            throw failure
          }
          return payload
        }

        function errorText(t, error) {
          const code = typeof error?.code === 'string' ? error.code : undefined
          if (code !== undefined && ERROR_KEYS[code] !== undefined) return t(ERROR_KEYS[code])
          console.warn('[chat-delete] deletion failed:', code ?? 'unknown', error instanceof Error ? error.message : String(error))
          return t('error.generic')
        }

        function navigationContext(sessionId) {
          let isMainView = false
          let workspaceId
          try {
            const sessions = ctx.get('sessions')
            const list = sessions?.list?.getSnapshot?.()
            isMainView = (list?.byId?.[sessionId]?.retainedBy?.mainView ?? 0) > 0
            const workspaces = ctx.get('workspaces')
            const snapshot = workspaces?.list?.getSnapshot?.()
            workspaceId = snapshot?.items?.find(item => Array.isArray(item.sessionIds) && item.sessionIds.includes(sessionId))?.workspaceId
          } catch (reason) {
            console.warn('[chat-delete] could not read navigation context:', reason)
          }
          return { isMainView, workspaceId }
        }

        function openDialog(sessionId, displayTitle) {
          requestStore.set({ sessionId, displayTitle, ...navigationContext(sessionId) })
        }

        function closeDialog() {
          requestStore.set(null)
        }

        function focusSidebarFallback() {
          const toggle = document.querySelector('[data-sidebar-toggle]')
          if (toggle instanceof HTMLElement) {
            toggle.focus()
            return true
          }
          return false
        }

        function RowDeleteButton({ sessionId, displayTitle, t }) {
          return h('button', {
            type: 'button',
            className: 'dshcd-icon-button',
            title: t('action.delete'),
            'aria-label': t('action.delete'),
            onClick: () => { openDialog(sessionId, displayTitle) },
          }, h(TrashIcon))
        }

        function MenuDeleteItem({ sessionId, displayTitle, useMenuOpenState, t }) {
          const [, setMenuOpen] = useMenuOpenState()
          return h('button', {
            type: 'button',
            role: 'menuitem',
            className: 'dshcd-menu-item',
            onClick: () => {
              setMenuOpen(false)
              openDialog(sessionId, displayTitle)
            },
          },
          h('span', { className: 'dshcd-menu-icon' }, h(TrashIcon)),
          h('span', { className: 'dshcd-menu-label' }, t('action.delete')))
        }

        function ConfirmDialog({ request, t }) {
          const [busy, setBusy] = React.useState(false)
          const [error, setError] = React.useState(null)
          const dialogRef = React.useRef(null)
          const cancelRef = React.useRef(null)
          const titleId = React.useId()
          const descriptionId = React.useId()
          const activeNoteId = React.useId()
          const archivedNoteId = React.useId()

          React.useEffect(() => {
            const previouslyFocused = document.activeElement
            cancelRef.current?.focus()
            return () => {
              if (previouslyFocused instanceof HTMLElement && previouslyFocused.isConnected) {
                previouslyFocused.focus()
              } else {
                focusSidebarFallback()
              }
            }
          }, [])

          React.useEffect(() => {
            if (busy) {
              dialogRef.current?.focus()
              return
            }
            if (error !== null) cancelRef.current?.focus()
          }, [busy, error])

          const requestClose = React.useCallback(() => {
            if (!busy) closeDialog()
          }, [busy])

          React.useEffect(() => {
            const onKeyDown = (event) => {
              if (event.key === 'Escape') {
                event.preventDefault()
                event.stopPropagation()
                requestClose()
                return
              }
              if (event.key !== 'Tab') return
              const root = dialogRef.current
              if (root === null) return
              const focusable = [...root.querySelectorAll(
                'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
              )].filter(element => element.getClientRects().length > 0)
              if (focusable.length === 0) {
                event.preventDefault()
                root.focus()
                return
              }
              const first = focusable[0]
              const last = focusable[focusable.length - 1]
              if (!root.contains(document.activeElement)) {
                event.preventDefault()
                first.focus()
              } else if (event.shiftKey && (document.activeElement === first || document.activeElement === root)) {
                event.preventDefault()
                last.focus()
              } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault()
                first.focus()
              }
            }
            window.addEventListener('keydown', onKeyDown, true)
            return () => { window.removeEventListener('keydown', onKeyDown, true) }
          }, [requestClose])

          const confirm = React.useCallback(() => {
            if (busy) return
            setBusy(true)
            setError(null)
            requestDelete(request.sessionId).then((payload) => {
              const partial = Array.isArray(payload?.failedSessionIds) && payload.failedSessionIds.length > 0
              noticeStore.set({
                id: `${Date.now()}-${Math.random()}`,
                partial,
                text: t(partial ? 'notice.deletedPartial' : 'notice.deleted'),
              })
              if (request.isMainView) {
                try {
                  ctx.get('uiWorkspace')?.startSession(request.workspaceId)
                } catch (reason) {
                  console.warn('[chat-delete] could not leave the deleted chat:', reason)
                }
              }
              closeDialog()
            }).catch((reason) => {
              setBusy(false)
              setError(errorText(t, reason))
            })
          }, [busy, request, t])

          const title = t('dialog.title')
          const displayTitle = request.displayTitle || t('untitled')
          return h('div', { className: 'dshcd-modal-root' },
            h('div', { className: 'dshcd-modal-mask', 'aria-hidden': true, onClick: requestClose }),
            h('div', {
              ref: dialogRef,
              className: 'dshcd-modal',
              role: 'dialog',
              'aria-modal': 'true',
              'aria-labelledby': titleId,
              'aria-describedby': `${descriptionId} ${activeNoteId} ${archivedNoteId}`,
              tabIndex: -1,
            },
            h('div', { className: 'dshcd-header' },
              h('h2', { className: 'dshcd-title', id: titleId }, title),
              h('button', {
                type: 'button',
                className: 'dshcd-close',
                'aria-label': t('dialog.close'),
                disabled: busy,
                onClick: requestClose,
              }, h(CloseIcon))),
            h('p', { className: 'dshcd-description', id: descriptionId }, t('dialog.description', { title: displayTitle })),
            h('div', { className: 'dshcd-body' },
              h('p', { className: 'dshcd-note', id: activeNoteId }, t('dialog.noteActive')),
              h('p', { className: 'dshcd-note', id: archivedNoteId }, t('dialog.noteArchived')),
              busy && h('p', { className: 'dshcd-status', role: 'status' }, t('dialog.deleting')),
              error !== null && h('p', { className: 'dshcd-error', role: 'alert' }, error)),
            h('div', { className: 'dshcd-footer' },
              h('button', {
                ref: cancelRef,
                type: 'button',
                className: 'dshcd-button',
                disabled: busy,
                onClick: requestClose,
              }, t('dialog.cancel')),
              h('button', {
                type: 'button',
                className: 'dshcd-button dshcd-button-danger',
                disabled: busy,
                onClick: confirm,
              }, busy ? t('dialog.deleting') : t('dialog.confirm')))))
        }

        function NoticeToast({ notice, t }) {
          const toastRef = React.useRef(null)
          const dismiss = React.useCallback(() => {
            if (toastRef.current?.contains(document.activeElement) === true) focusSidebarFallback()
            noticeStore.set(null)
          }, [])
          React.useEffect(() => {
            let timer
            const hide = () => {
              // Keep keyboard focus inside the visible notice instead of dropping it to the page body.
              if (toastRef.current?.contains(document.activeElement) === true) {
                timer = window.setTimeout(hide, 2000)
                return
              }
              noticeStore.set(null)
            }
            timer = window.setTimeout(hide, 6000)
            return () => {
              window.clearTimeout(timer)
            }
          }, [notice.id])
          return h('div', {
            ref: toastRef,
            className: 'dshcd-toast',
            role: 'status',
            'aria-live': 'polite',
          },
          h('span', { className: 'dshcd-toast-text' }, notice.text),
          h('button', {
            type: 'button',
            className: 'dshcd-toast-close',
            'aria-label': t('notice.dismiss'),
            onClick: dismiss,
          }, h(CloseIcon)))
        }

        function DeleteConfirmOverlay({ useChatDeleteRequest, useChatDeleteNotice, t }) {
          const request = useChatDeleteRequest(snapshot => snapshot)
          const notice = useChatDeleteNotice(snapshot => snapshot)
          if (request === null && notice === null) return null
          return createPortal(
            h(React.Fragment, null,
              request === null ? null : h(ConfirmDialog, { key: request.sessionId, request, t }),
              notice === null ? null : h(NoticeToast, { key: notice.id, notice, t })),
            document.body,
          )
        }

        const overlayInject = () => ({
          hooks: { chatDeleteRequest: requestStore, chatDeleteNotice: noticeStore },
        })

        ctx.slots.inject('sidebar.workspaces.session.row.action', () => ctx.slots.register({
          name: 'sidebar.workspaces.session.row.action',
          id: 'chat-delete.delete',
          order: 300,
          locale: NS,
        }, RowDeleteButton))

        ctx.slots.inject('sidebar.workspaces.session.menu.item', () => ctx.slots.register({
          name: 'sidebar.workspaces.session.menu.item',
          id: 'chat-delete.delete',
          order: 550,
          locale: NS,
        }, MenuDeleteItem))

        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'chat-delete.confirm',
          locale: NS,
          inject: overlayInject,
        }, DeleteConfirmOverlay))
      },
    }
  },
})
