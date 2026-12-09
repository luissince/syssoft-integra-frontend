
import React from 'react';
import { connect } from 'react-redux';
import PropTypes from 'prop-types';

import { removeDownload } from '../redux/downloadSlice';
import { removeWhatsAppMessage } from '@/redux/whatsappSlice';
import { removeJob as removeEmailJob } from '@/redux/emailSlice';
import { removeExport } from '@/redux/fileExportSlice';
import {
  LoaderCircle,
  CheckCircle2,
  CircleAlert,
  Circle,
  ChevronUp,
  ChevronDown,
  X,
} from 'lucide-react';

class BackgroundJobs extends React.Component {
  constructor(props) {
    super(props);

    this.state = {
      visible: false,
      isCollapsed: false,
      isClosing: false,
    };

    // Indica si debemos limpiar los trabajos al terminar el cierre.
    this.closeShouldCleanup = false;
  }

  componentDidUpdate(prevProps) {
    const jobTypes = ['download', 'whatsapp', 'email', 'fileExport'];

    const hasNewJobs = jobTypes.some((type) => {
      const currentJobs = this.props[type]?.jobs || [];
      const previousJobs = prevProps[type]?.jobs || [];

      return currentJobs.some(
        (item) => !previousJobs.some((previous) => previous.id === item.id),
      );
    });

    if (hasNewJobs) {
      this.showDownloader();
    }
  }

  showDownloader = () => {
    this.closeShouldCleanup = false;

    this.setState({
      visible: true,
      isClosing: false,
      isCollapsed: false,
    });
  };

  getJobs = () => {
    const { download, whatsapp, email, fileExport } = this.props;

    return [
      ...(download?.jobs || []).map((item) => ({
        ...item,
        type: 'download',
      })),

      ...(fileExport.jobs || []).map(item => ({
        ...item,
        type: 'export',
      })),

      ...(whatsapp?.jobs || []).map((item) => ({
        ...item,
        type: 'whatsapp',
      })),

      ...(email?.jobs || []).map((item) => ({
        ...item,
        type: 'email',
      })),
    ].sort((a, b) => b.timestamp - a.timestamp);
  };

  areAllJobsFinished = () => {
    const jobs = this.getJobs();

    return jobs.every(
      (item) => item.status === 'success' || item.status === 'error',
    );
  };

  cleanupFinishedJobs = () => {
    const { download, whatsapp, email, fileExport } = this.props;

    for (const item of download?.jobs || []) {
      if (item.status === 'success' || item.status === 'error') {
        this.props.removeDownload({ id: item.id });
      }
    }

    for (const item of whatsapp?.jobs || []) {
      if (item.status === 'success' || item.status === 'error') {
        this.props.removeWhatsAppMessage(item.id);
      }
    }

    for (const item of email?.jobs || []) {
      if (item.status === 'success' || item.status === 'error') {
        this.props.removeEmailJob({ id: item.id });
      }
    }

    for (const item of fileExport?.jobs || []) {
      if (item.status === 'success' || item.status === 'error') {
        this.props.removeExport({ id: item.id });
      }
    }
  };

  handleClose = () => {
    // Solo limpiar si todos los procesos terminaron.
    this.closeShouldCleanup = this.areAllJobsFinished();

    this.setState({
      visible: false,
      isClosing: true,
      isCollapsed: false,
    });
  };

  handlePanelTransitionEnd = (event) => {
    // Evitar procesar transiciones de elementos internos.
    if (
      event.target !== event.currentTarget ||
      event.propertyName !== 'opacity'
    ) {
      return;
    }

    // Si llegó otro trabajo durante el cierre, no hacer nada.
    if (this.state.visible || !this.state.isClosing) return;

    const shouldCleanup = this.closeShouldCleanup;

    this.closeShouldCleanup = false;

    this.setState({
      isClosing: false,
    });

    if (shouldCleanup) {
      this.cleanupFinishedJobs();
    }
  };

  handleCollapse = () => {
    this.setState((prevState) => ({
      isCollapsed: !prevState.isCollapsed,
    }));
  };

  renderJob(item) {
    const statusConfig = {
      pending: {
        label: 'En proceso',
        className: 'text-sky-600 dark:text-sky-400',
        Icon: LoaderCircle,
        iconClassName: 'animate-spin',
      },
      success: {
        label: 'Completado',
        className: 'text-emerald-600 dark:text-emerald-400',
        Icon: CheckCircle2,
      },
      error: {
        label: 'Error',
        className: 'text-red-600 dark:text-red-400',
        Icon: CircleAlert,
      },
    };

    const status = statusConfig[item.status] || {
      label: item.status,
      className: 'text-gray-500 dark:text-gray-400',
      Icon: Circle,
    };

    const StatusIcon = status.Icon;

    return (
      <li
        key={`${item.type}-${item.id}`}
        className="flex items-start gap-3 border-b border-gray-100 px-4 py-3 last:border-b-0 dark:border-zinc-700"
      >
        <StatusIcon
          size={18}
          strokeWidth={2}
          className={`mt-0.5 shrink-0 ${status.className} ${status.iconClassName || ''}`}
        />

        <div className="min-w-0 flex-1">
          {item.type === 'email' && (
            <div className="truncate text-sm font-semibold text-gray-800 dark:text-gray-100">
              Correo a {item.to}
            </div>
          )}

          <div className="break-words text-sm text-gray-700 dark:text-gray-300">
            {item.message}
          </div>

          <div className={`mt-1 text-xs ${status.className}`}>
            {status.label}
          </div>
        </div>
      </li>
    );
  }

  render() {
    const { isCollapsed, visible, isClosing } = this.state;

    const jobs = this.getJobs();

    if ((!visible && !isClosing) || jobs.length === 0) {
      return null;
    }

    return (
      <div
        className={[
          'fixed right-3 bottom-0 z-50 w-[calc(100vw-24px)] max-w-md md:right-4 md:bottom-4',
          'transition-[opacity,transform] duration-200 ease-in-out',
          visible
            ? 'translate-y-0 scale-100 opacity-100'
            : 'pointer-events-none translate-y-2 scale-95 opacity-0',
        ].join(' ')}
        onTransitionEnd={this.handlePanelTransitionEnd}
      >
        <div className="overflow-hidden rounded border border-gray-200 bg-white shadow-xl dark:border-zinc-700 dark:bg-zinc-900">

          {/* HEADER */}
          <div className="flex items-center justify-between bg-gray-800 px-4 py-3 text-white dark:bg-zinc-800">
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate text-sm font-semibold">
                Procesos en segundo plano
              </span>

              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-white/20 px-1.5 text-xs font-medium">
                {jobs.length}
              </span>
            </div>

            <div className="ml-3 flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={this.handleCollapse}
                aria-label={isCollapsed ? 'Expandir procesos' : 'Contraer procesos'}
                aria-expanded={!isCollapsed}
                className="rounded-md p-1.5 text-gray-200 transition-colors hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-white/50"
              >
                {isCollapsed ? (
                  <ChevronUp size={18} />
                ) : (
                  <ChevronDown size={18} />
                )}
              </button>

              <button
                type="button"
                onClick={this.handleClose}
                aria-label="Cerrar procesos"
                className="rounded-md p-1.5 text-gray-200 transition-colors hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-white/50"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* CONTENT */}
          <div
            className={[
              'overflow-y-auto transition-[max-height,opacity] duration-300 ease-in-out',
              isCollapsed
                ? 'max-h-0 opacity-0'
                : 'max-h-[60vh] opacity-100',
            ].join(' ')}
            aria-hidden={isCollapsed}
          >
            <ul>
              {jobs.map((item) => this.renderJob(item))}
            </ul>
          </div>
        </div>
      </div>
    );
  }
}

BackgroundJobs.propTypes = {
  download: PropTypes.shape({
    jobs: PropTypes.array,
  }),
  whatsapp: PropTypes.shape({
    jobs: PropTypes.array,
  }),
  email: PropTypes.shape({
    jobs: PropTypes.array,
  }),
  fileExport: PropTypes.shape({
    jobs: PropTypes.array,
  }),
  removeDownload: PropTypes.func,
  removeWhatsAppMessage: PropTypes.func,
  removeEmailJob: PropTypes.func,
  removeExport: PropTypes.func,
};

const mapStateToProps = (state) => ({
  download: state.download,
  whatsapp: state.whatsapp,
  email: state.email,
  fileExport: state.fileExport,
});

const mapDispatchToProps = {
  removeDownload,
  removeWhatsAppMessage,
  removeEmailJob,
  removeExport,
};

const ConnectedBackgroundJobs = connect(
  mapStateToProps,
  mapDispatchToProps,
)(BackgroundJobs);

export default ConnectedBackgroundJobs;
