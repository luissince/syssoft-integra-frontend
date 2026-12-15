
import { useEffect, useState, useCallback } from 'react';
import { isEmpty } from '../../../../helper/utils.helper';
import { loadEmpresa } from '../../../../network/rest/principal.network';
import SuccessReponse from '../../../../model/class/response';
import ErrorResponse from '../../../../model/class/error-response';
import { CANCELED } from '../../../../model/types/types';
import { images } from '../../../../helper';

import ContainerWrapper from '../../../../components/Container';
import Title from '../../../../components/Title';
import { useAppSelector } from '@/redux/hooks';
import { useHistory, useLocation } from "react-router-dom";
import { cn } from '@/lib/utils';
import { Pencil } from 'lucide-react';
import Image from '@/components/Image';

function Empresa() {
  const token = useAppSelector((state) => state.principal);

  const history = useHistory();
  const location = useLocation();

  const [empresa, setEmpresa] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("Cargando información de la tabla...");

  useEffect(() => {
    const abortController = new AbortController();

    const fillTable = async () => {
      setLoading(true);

      const { success, data, message, type } = await loadEmpresa(abortController.signal);

      if (!success) {
        if (type === CANCELED) return;

        setLoadingMessage(message);
        setLoading(false);
        return;
      }

      setLoading(false);
      setEmpresa([data]);
    };

    fillTable();

    return () => {
      abortController.abort();
    };
  }, []);

  const handleEdit = useCallback(
    (idEmpresa) => {
      history.push({
        pathname: `${location.pathname}/proceso`,
        search: '?idEmpresa=' + idEmpresa,
      });
    },
    [history, location.pathname]
  );

  const renderBody = () => {
    if (loading) {
      return (
        <tr>
          <td colSpan={7} className="px-4 py-12 text-center">
            <div className="flex flex-col items-center justify-center gap-3">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600" />
              <span className="text-sm text-gray-500">
                {loadingMessage}
              </span>
            </div>
          </td>
        </tr>
      );
    }

    if (isEmpty(empresa)) {
      return (
        <tr>
          <td
            colSpan={7}
            className="px-4 py-12 text-center text-sm text-gray-500"
          >
            ¡No hay datos registrados!
          </td>
        </tr>
      );
    }

    return empresa.map((item, index) => (
      <tr
        key={item.idEmpresa || index}
        className="transition-colors hover:bg-gray-50"
      >
        <td className="whitespace-nowrap px-3 py-3 text-center text-gray-500">
          {index + 1}
        </td>

        <td className="whitespace-nowrap px-3 py-3 text-gray-700">
          {item.documento}
        </td>

        <td className="px-3 py-3 font-medium text-gray-800">
          {item.razonSocial}
        </td>

        <td className="px-3 py-3 text-gray-600">
          {item.nombreEmpresa}
        </td>

        <td className="px-3 py-3">
          <div className="w-full flex justify-center items-center">
            <div className="max-w-24 aspect-square relative flex items-center justify-center overflow-hidden border border-gray-200 rounded">
              <Image
                default={images.noImage}
                src={item.rutaLogo}
                alt={"Logo"}
                overrideClass="max-w-full max-h-full w-auto h-auto object-contain block"
              />
            </div>
          </div>
        </td>

        <td className="px-3 py-3">
          <div className="w-full flex justify-center items-center">
            <div className="max-w-24 aspect-square relative flex items-center justify-center overflow-hidden border border-gray-200 rounded">
              <Image
                default={images.noImage}
                src={item.rutaImage}
                alt={"Imagen"}
                overrideClass="max-w-full max-h-full w-auto h-auto object-contain block"
              />
            </div>
          </div>
        </td>

        <td className="px-3 py-3 text-center">
          <button
            onClick={() => handleEdit(item.idEmpresa)}
            className={cn(
              "inline-flex items-center justify-center gap-2",
              "px-3 py-2",
              "transition rounded",
              "bg-gray-100 text-gray-600 text-sm font-medium",
              "hover:bg-gray-300",
              "focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-offset-2",
              "active:bg-blue-100 active:scale-[0.97]",
              "disabled:text-gray-400 disabled:bg-gray-100 disabled:cursor-not-allowed",
            )}
          >
            <Pencil className="w-5 h-5 text-yellow-500" />
          </button>
        </td>
      </tr>
    ));
  };

  return (
    <ContainerWrapper>
      <Title
        title="Empresa"
        subTitle="LISTA"
        handleGoBack={() => history.goBack()}
      />

      <div className="rounded border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead className="bg-gray-100 font-medium text-xs text-gray-500 uppercase tracking-wider">
              <tr>
                <th className="w-[5%] px-3 py-3 text-center">#</th>
                <th className="w-[15%] px-3 py-3">N° Documento</th>
                <th className="w-[20%] px-3 py-3">Razón Social</th>
                <th className="w-[20%] px-3 py-3">Nombre Comercial</th>
                <th className="w-[15%] px-3 py-3 text-center">Logo</th>
                <th className="w-[15%] px-3 py-3 text-center">Imagen</th>
                <th className="w-[10%] px-3 py-3 text-center">Editar</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {renderBody()}
            </tbody>
          </table>
        </div>
      </div>
    </ContainerWrapper>
  );
}

export default Empresa; 
