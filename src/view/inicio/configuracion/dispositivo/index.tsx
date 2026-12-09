
import ContainerWrapper from "@/components/Container";
import Title from "@/components/Title";
import { Settings } from "lucide-react";

import PrinterDevice from "./PrinterDevice";
import ScaleDevice from "./ScaleDevice";

import { useHistory } from "react-router-dom";

const Devices = () => {
    const history = useHistory();

    return (
        <ContainerWrapper>
            <Title
                title="Dispositivos"
                subTitle="Configuración"
                icon={<Settings size={20} />}
                handleGoBack={() => history.goBack()}
            />

            <div className="flex flex-col gap-5">
                <PrinterDevice />
                <ScaleDevice />
            </div>
        </ContainerWrapper>
    );
};

export default Devices;
